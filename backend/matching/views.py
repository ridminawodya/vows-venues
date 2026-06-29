from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import generics, status
from django.shortcuts import get_object_or_404

from .models import CouplePreference, VendorScore, FormResponse
from .serializers import CouplePreferenceSerializer, VendorScoreSerializer, FormResponseSerializer
from accounts.models import CoupleProfile


class CouplePreferenceView(APIView):
    """
    GET  /api/matching/preferences/<couple_id>/
    PATCH /api/matching/preferences/<couple_id>/
    """
    def get(self, request, couple_id):
        couple = get_object_or_404(CoupleProfile, couple_id=couple_id)
        pref, _ = CouplePreference.objects.get_or_create(couple=couple)
        return Response(CouplePreferenceSerializer(pref).data)

    def patch(self, request, couple_id):
        couple = get_object_or_404(CoupleProfile, couple_id=couple_id)
        pref, _ = CouplePreference.objects.get_or_create(couple=couple)
        ser = CouplePreferenceSerializer(pref, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()

        # Trigger async recalculation
        from .tasks import recalculate_matches
        recalculate_matches.delay(couple.pk)

        return Response(ser.data)


class RunMatchingView(APIView):
    """
    POST /api/matching/run/<couple_id>/
    Synchronously run the matching engine and return ranked results.
    (For small datasets; use the async task for production.)
    """
    def post(self, request, couple_id):
        couple = get_object_or_404(CoupleProfile, couple_id=couple_id)
        from .engine import run_matching
        results = run_matching(couple)
        return Response({"couple_id": couple_id, "results": results})


class MatchResultsView(generics.ListAPIView):
    """
    GET /api/matching/results/<couple_id>/
    Returns cached VendorScore rows sorted by final_score desc.
    Optional: ?category=Venue
    """
    serializer_class = VendorScoreSerializer

    def get_queryset(self):
        couple_id = self.kwargs["couple_id"]
        couple = get_object_or_404(CoupleProfile, couple_id=couple_id)
        qs = VendorScore.objects.filter(couple=couple, hard_pass=True).select_related(
            "package", "package__vendor", "package__vendor__category"
        )
        category = self.request.query_params.get("category")
        if category:
            qs = qs.filter(package__vendor__category__name__iexact=category)
        return qs.order_by("-final_score")


class FormResponseImportView(APIView):
    """
    POST /api/matching/import/
    Body: { responses: [{response_id, submitted_at, ...raw fields...}] }
    Bulk-import raw Google Form rows and queue processing tasks.
    """
    def post(self, request):
        rows = request.data.get("responses", [])
        if not isinstance(rows, list):
            return Response({"error": "responses must be a list"}, status=400)

        created, skipped = 0, 0
        task_ids = []

        for row in rows:
            response_id = row.get("response_id") or row.get("Timestamp", "")
            if not response_id:
                skipped += 1
                continue

            fr, was_created = FormResponse.objects.get_or_create(
                response_id=str(response_id),
                defaults={
                    "submitted_at": row.get("submitted_at") or row.get("Timestamp"),
                    "raw_data": row,
                },
            )
            if was_created:
                created += 1
                from .tasks import process_form_response
                task = process_form_response.delay(fr.pk)
                task_ids.append(task.id)
            else:
                skipped += 1

        return Response({"created": created, "skipped": skipped, "tasks": len(task_ids)})

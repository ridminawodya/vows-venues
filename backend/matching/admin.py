from django.contrib import admin
from .models import CouplePreference, VendorScore, FormResponse

@admin.register(CouplePreference)
class CouplePreferenceAdmin(admin.ModelAdmin):
    list_display = ["couple", "req_religion", "req_district", "updated_at"]

@admin.register(VendorScore)
class VendorScoreAdmin(admin.ModelAdmin):
    list_display  = ["couple", "package", "hard_pass", "soft_score", "final_score", "computed_at"]
    list_filter   = ["hard_pass"]
    ordering      = ["-final_score"]

@admin.register(FormResponse)
class FormResponseAdmin(admin.ModelAdmin):
    list_display  = ["response_id", "submitted_at", "processed", "couple_profile"]
    list_filter   = ["processed"]
    actions       = ["reprocess"]

    def reprocess(self, request, queryset):
        from matching.tasks import process_form_response
        for fr in queryset:
            fr.processed = False
            fr.save()
            process_form_response.delay(fr.pk)
        self.message_user(request, f"Queued {queryset.count()} responses for reprocessing.")
    reprocess.short_description = "Re-process selected form responses"

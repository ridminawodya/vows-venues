from rest_framework import viewsets
from rest_framework.response import Response


class ReportViewSet(viewsets.ViewSet):

    def list(self, request):

        data = {
            "message": "Reports API working",
            "status": "success"
        }

        return Response(data)
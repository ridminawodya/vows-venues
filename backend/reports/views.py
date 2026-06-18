from rest_framework.views import APIView
from rest_framework.response import Response

class PDFReportView(APIView):

    def get(self, request):
        return Response({
            "message": "PDF Report Generated"
        })


class CSVReportView(APIView):

    def get(self, request):
        return Response({
            "message": "CSV Report Generated"
        })
from django.contrib import admin
from .models import User, OTPToken, KYCDocument, RolePermission, Report, FraudFlag, AuditLog

admin.site.register(User)
admin.site.register(OTPToken)
admin.site.register(KYCDocument)
admin.site.register(RolePermission)
# Register your models here.
admin.site.register(Report)
admin.site.register(FraudFlag)
admin.site.register(AuditLog)

..

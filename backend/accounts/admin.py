from django.contrib import admin
from .models import User, OTPToken, KYCDocument, RolePermission

admin.site.register(User)
admin.site.register(OTPToken)
admin.site.register(KYCDocument)
admin.site.register(RolePermission)
# Register your models here.

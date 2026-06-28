from django.contrib import admin
from .models import CustomerRequirement, VendorPackage

admin.site.register(CustomerRequirement)
admin.site.register(VendorPackage)
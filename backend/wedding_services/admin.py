from django.contrib import admin
from .models import WeddingServiceRequest

@admin.register(WeddingServiceRequest)
class WeddingServiceRequestAdmin(admin.ModelAdmin):
    # This displays columns clearly in a list view
    list_display = ('full_name', 'email', 'phone', 'wedding_date', 'budget')
    # Adds searchable criteria filters
    search_fields = ('full_name', 'email', 'phone')
    list_filter = ('wedding_date', 'wedding_style')
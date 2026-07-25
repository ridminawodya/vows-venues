from django.contrib import admin

from .models import ChecklistItem, Engagement, Milestone

admin.site.register(Engagement)
admin.site.register(Milestone)
admin.site.register(ChecklistItem)

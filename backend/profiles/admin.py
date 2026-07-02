from django.contrib import admin
from .models import Profile, HardConstraint, SoftPreference, Horoscope, MatchResult, EducationLevel

admin.site.register(EducationLevel)
admin.site.register(HardConstraint)
admin.site.register(SoftPreference)
admin.site.register(Horoscope)
admin.site.register(MatchResult)

@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("full_name", "gender", "age", "religion", "district", "profile_completion_pct")
    search_fields = ("full_name", "religion", "district")

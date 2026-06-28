from rest_framework import serializers
from .models import CustomerRequirement



class CustomerRequirementSerializer(serializers.ModelSerializer):

    class Meta:
        model = CustomerRequirement

        fields = [

            "full_name",
            "email",
            "phone",
            "wedding_date",
            "location",
            "guest_count",
            "budget",
            "wedding_style",
            "meal_type",
            "notes",

            "venue",
            "catering",
            "photography",
            "decoration",
            "music",
            "makeup",
            "transport",
            "cake",
            "dress",
            "jewellery",
            "planner",
            "hall",

        ]


    def to_internal_value(self, data):

        # Convert React camelCase to Django snake_case

        mapping = {

            "fullName":"full_name",
            "weddingDate":"wedding_date",
            "guestCount":"guest_count",
            "weddingStyle":"wedding_style",
            "mealType":"meal_type"

        }


        new_data = data.copy()


        for old,new in mapping.items():

            if old in new_data:

                new_data[new] = new_data.pop(old)



        return super().to_internal_value(new_data)
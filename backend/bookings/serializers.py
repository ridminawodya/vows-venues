from rest_framework import serializers

from .models import Booking



class BookingSerializer(serializers.ModelSerializer):


    venue_name = serializers.CharField(

        source="venue.venue_name",

        read_only=True

    )



    class Meta:


        model = Booking


        fields = [

            "id",

            "venue",

            "venue_name",

            "customer_name",

            "email",

            "booking_type",

            "booking_date",

            "status",

            "expires_at",

            "created_at",

            "updated_at"

        ]
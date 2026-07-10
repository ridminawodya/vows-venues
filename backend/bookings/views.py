from rest_framework import viewsets
from rest_framework.decorators import action
from django.utils import timezone
from rest_framework.response import Response
from rest_framework import status

from .models import Booking
from .serializers import BookingSerializer



class BookingViewSet(viewsets.ModelViewSet):

    queryset = Booking.objects.all()

    serializer_class = BookingSerializer



    def create(self, request, *args, **kwargs):

        email = request.data.get("email")


        existing_booking = Booking.objects.filter(
            email=email,
            status="pending"
        ).first()



        if existing_booking:


            if timezone.now() <= existing_booking.expires_at:


                data=request.data.copy()


                data["expires_at"] = existing_booking.expires_at



                serializer=self.get_serializer(

                    existing_booking,

                    data=data,

                    partial=True

                )


                serializer.is_valid(
                    raise_exception=True
                )


                serializer.save()


                return Response(
                    serializer.data
                )


            else:


                existing_booking.status="expired"

                existing_booking.save()




        return super().create(
            request,
            *args,
            **kwargs
        )





    def update(self, request,*args,**kwargs):


        booking=self.get_object()



        if timezone.now() > booking.expires_at:


            booking.status="expired"

            booking.save()


            return Response(

                {
                "error":
                "Booking expired"
                },

                status=400
            )



        data=request.data.copy()


        data["expires_at"]=booking.expires_at



        serializer=self.get_serializer(

            booking,

            data=data,

            partial=True

        )


        serializer.is_valid(
            raise_exception=True
        )


        serializer.save()



        return Response(serializer.data)






    @action(
        detail=True,
        methods=["post"]
    )
    def confirm(self,request,pk=None):


        booking=self.get_object()



        if booking.status=="expired":


            return Response(

                {
                "error":
                "Booking expired"
                },

                status=400

            )



        booking.status="confirmed"

        booking.save()



        return Response(

            {
            "message":
            "Booking confirmed",

            "booking":
            BookingSerializer(booking).data

            }

        )
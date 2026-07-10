# wedding/views.py

import json
import logging
from decimal import Decimal
from datetime import datetime

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.shortcuts import get_object_or_404
from django.core.validators import validate_email
from django.core.exceptions import ValidationError
from django.utils.dateparse import parse_date


from .models import CustomerRequirement, VendorPackage
from .matching import recommend_packages



logger = logging.getLogger(__name__)



# ==========================================================
# VALIDATION
# ==========================================================

def validate_wedding_request_data(data):

    errors = []
    cleaned = {}


    # Full name

    full_name = data.get("fullName","").strip()

    if not full_name or len(full_name)<2:
        errors.append("Full name is required.")

    else:
        cleaned["full_name"] = full_name



    # Email

    email = data.get("email","").strip().lower()

    try:

        validate_email(email)
        cleaned["email"] = email

    except ValidationError:

        errors.append("Invalid email address.")




    # Phone

    phone = data.get("phone","").strip()

    if len(phone.replace("+","").replace("-","").replace(" ","")) < 10:

        errors.append(
            "Phone number must contain 10 digits."
        )

    else:

        cleaned["phone"] = phone




    # Wedding date

    date_value = data.get("weddingDate","")

    wedding_date = parse_date(date_value)


    if not wedding_date:

        errors.append(
            "Invalid wedding date."
        )

    elif wedding_date < datetime.now().date():

        errors.append(
            "Wedding date cannot be in the past."
        )

    else:

        cleaned["wedding_date"] = wedding_date




    # Location

    location = data.get("location","").strip()

    if not location:

        errors.append(
            "Location required."
        )

    else:

        cleaned["location"] = location




    # Guest count

    try:

        guest_count = int(
            data.get("guestCount",0)
        )

        if guest_count <=0:

            errors.append(
                "Guest count must be greater than 0."
            )

        else:

            cleaned["guest_count"] = guest_count


    except:

        errors.append(
            "Invalid guest count."
        )




    # Budget

    try:

        budget = Decimal(
            str(data.get("budget",0))
        )


        if budget <=0:

            errors.append(
                "Budget must be greater than 0."
            )

        else:

            cleaned["budget"] = budget


    except:

        errors.append(
            "Invalid budget."
        )





    # Optional fields


    cleaned["wedding_style"] = (
        data.get(
            "weddingStyle",
            "Traditional"
        )
    )


    cleaned["meal_type"] = (
        data.get(
            "mealType",
            "Buffet"
        )
    )


    cleaned["notes"] = data.get(
        "notes",
        ""
    )




    # Services

    services = [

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
        "hall"

    ]


    for service in services:

        cleaned[service] = bool(
            data.get(service,False)
        )




    return (

        len(errors)==0,

        " | ".join(errors),

        cleaned

    )





# ==========================================================
# 1. SAVE CUSTOMER REQUEST
# ==========================================================


@csrf_exempt
@require_http_methods(["POST"])
def wedding_request(request):


    try:

        data = json.loads(
            request.body
        )


    except:


        return JsonResponse(

            {
                "status":"error",
                "message":"Invalid JSON"
            },

            status=400

        )



    valid,message,cleaned = (
        validate_wedding_request_data(data)
    )



    if not valid:


        return JsonResponse(

            {
                "status":"error",
                "message":message
            },

            status=400

        )



    try:


        customer = (
            CustomerRequirement.objects.create(
                **cleaned
            )
        )



        return JsonResponse(

            {

            "status":"success",

            "message":
            "Wedding request saved successfully!",


            "data":{

                "id":customer.id,

                "name":customer.full_name,

                "status":customer.status

            }

            },


            status=201

        )


    except Exception as e:


        logger.error(e)



        return JsonResponse(

            {
                "status":"error",
                "message":
                str(e)
            },

            status=500

        )






# ==========================================================
# 2. DASHBOARD
# ==========================================================


@require_http_methods(["GET"])
def dashboard(request):


    return JsonResponse({

        "status":"success",

        "data":{

        "total_bookings":
        CustomerRequirement.objects.count(),


        "pending_bookings":
        CustomerRequirement.objects.filter(
            status="Pending"
        ).count(),


        "confirmed_bookings":
        CustomerRequirement.objects.filter(
            status="Assigned"
        ).count(),


        "total_packages":
        VendorPackage.objects.count(),


        "approved_packages":
        VendorPackage.objects.filter(
            status="Approved"
        ).count()

        }

    })







# ==========================================================
# 3. CUSTOMER LIST
# ==========================================================


@require_http_methods(["GET"])
def list_customers(request):


    customers = CustomerRequirement.objects.all().order_by(
        "-submitted_at"
    )



    data=[]



    for c in customers:


        data.append({

            "id":c.id,

            "full_name":c.full_name,

            "email":c.email,

            "phone":c.phone,

            "location":c.location,

            "budget":float(c.budget),

            "guest_count":c.guest_count,

            "status":c.status,


            "assigned_package":
            c.assigned_package.package_name
            if c.assigned_package else None

        })




    return JsonResponse({

        "status":"success",

        "customers":data

    })







# ==========================================================
# 4. MATCH PACKAGES
# ==========================================================


@require_http_methods(["GET"])
def package_matching(request,customer_id):


    customer = get_object_or_404(
        CustomerRequirement,
        id=customer_id
    )



    results = recommend_packages(
        customer,
        top_n=3
    )



    output=[]


    for item in results:


        pkg=item["package"]


        output.append({

            "package_id":pkg.id,

            "package_name":
            pkg.package_name,


            "vendor":
            pkg.vendor_name,


            "score":
            item["score"]

        })




    return JsonResponse({

        "status":"success",

        "matches":output

    })







# ==========================================================
# 5. ASSIGN PACKAGE
# ==========================================================


@csrf_exempt
@require_http_methods(["POST"])
def assign_package(request,customer_id):


    data=json.loads(
        request.body
    )


    package_id=data.get(
        "package_id"
    )


    customer=get_object_or_404(
        CustomerRequirement,
        id=customer_id
    )


    package=get_object_or_404(
        VendorPackage,
        id=package_id,
        status="Approved"
    )


    customer.assigned_package=package

    customer.status="Assigned"

    customer.save()



    return JsonResponse({

        "status":"success",

        "message":
        "Package assigned successfully"

    })








# ==========================================================
# 6. LIST PACKAGES
# ==========================================================


@require_http_methods(["GET"])
def list_packages(request):


    packages=VendorPackage.objects.all()



    data=[]



    for p in packages:


        data.append({

            "id":p.id,

            "vendor_name":
            p.vendor_name,

            "package_name":
            p.package_name,

            "price":
            float(p.price),

            "status":
            p.status

        })



    return JsonResponse({

        "status":"success",

        "packages":data

    })






# ==========================================================
# 7. MANAGE PACKAGE
# ==========================================================


@csrf_exempt
@require_http_methods(["PATCH","DELETE"])
def manage_package(request,package_id):


    package=get_object_or_404(
        VendorPackage,
        id=package_id
    )



    if request.method=="DELETE":


        package.delete()


        return JsonResponse({

            "status":"success",

            "message":
            "Package deleted"

        })




    data=json.loads(
        request.body
    )


    package.status=data.get(
        "status",
        package.status
    )


    package.save()



    return JsonResponse({

        "status":"success",

        "message":
        "Package updated"

    })
from django.db import models

class User(models.Model):
    first_name = models.CharField(max_length=100)   




    last_name = models.CharField(max_length=100)




    email = models.EmailField(unique=True)




    phone = models.CharField(max_length=20)




    role = models.CharField(max_length=20)



    
    created_at = models.DateTimeField(auto_now_add=True)

from django.db import models


class User(models.Model):
    id = models.AutoField(primary_key=True)
    username = models.CharField(max_length=100)
    email = models.CharField(max_length=255, unique=True)
    role = models.CharField(max_length=20, default='customer')
    status = models.CharField(max_length=20, default='active')
    password = models.CharField(
    max_length=128
        )

    @property
    def is_authenticated(self):
        return True

    @property
    def is_anonymous(self):
        return False

    
    class Meta:
        managed = False
        db_table = 'users'


from django.contrib import admin
from .models import User 
# Register your models here.
@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ('id', 'username', 'email' , 'role', 'status')
    list_filter = ('role', 'status')
    search_fields = ('username', 'email')
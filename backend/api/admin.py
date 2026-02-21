from django.contrib import admin
from .models import Contact, Company, Deal, Task, Note

@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ('name', 'industry', 'email', 'owner', 'created_at')
    search_fields = ('name', 'industry')

@admin.register(Contact)
class ContactAdmin(admin.ModelAdmin):
    list_display = ('full_name', 'email', 'status', 'company', 'owner', 'created_at')
    list_filter = ('status',)
    search_fields = ('first_name', 'last_name', 'email')

@admin.register(Deal)
class DealAdmin(admin.ModelAdmin):
    list_display = ('title', 'value', 'stage', 'contact', 'owner', 'created_at')
    list_filter = ('stage',)
    search_fields = ('title',)

@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ('title', 'priority', 'status', 'due_date', 'owner')
    list_filter = ('status', 'priority')

@admin.register(Note)
class NoteAdmin(admin.ModelAdmin):
    list_display = ('owner', 'contact', 'deal', 'created_at')

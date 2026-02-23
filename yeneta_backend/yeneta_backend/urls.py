"""
URL configuration for yeneta_backend project.
"""
from django.contrib import admin
from django.urls import path, include, re_path
import os
from django.conf import settings
from django.conf.urls.static import static
from django.views.static import serve

urlpatterns = [
    path('admin/', admin.site.urls),
    
    # API endpoints
    path('api/users/', include('users.urls')),
    path('api/rag/', include('rag.urls')),
    path('api/ai-tools/', include('ai_tools.urls')),  # Changed from 'api/ai/' to 'api/ai-tools/'
    path('api/academics/', include('academics.urls')),
    path('api/communications/', include('communications.urls')),
    path('api/analytics/', include('analytics.urls')),
    path('api/alerts/', include('alerts.urls')),
]

# Serve static and media files directly in debug mode.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
elif os.getenv('SERVE_MEDIA_WITH_DJANGO', 'True').lower() == 'true':
    # `django.conf.urls.static.static` only works in DEBUG=True, so use an explicit route in local containers.
    urlpatterns += [
        re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT}),
    ]

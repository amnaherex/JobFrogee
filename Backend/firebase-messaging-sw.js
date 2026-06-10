// Firebase Cloud Messaging Service Worker
// This file handles push notifications when the app is in the background

// Import Firebase scripts for service worker
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

// Your Firebase configuration (same as in test page)
const firebaseConfig = {
  apiKey: "AIzaSyC-tI8URV6-ltu-97fQBP75Blpjc5252hE",
  authDomain: "jobforge-259c2.firebaseapp.com",
  projectId: "jobforge-259c2",
  storageBucket: "jobforge-259c2.firebasestorage.app",
  messagingSenderId: "1006591808634",
  appId: "1:1006591808634:web:019910867ae47fdb1d17c3"
};

// Initialize Firebase in service worker
firebase.initializeApp(firebaseConfig);

// Get Firebase Messaging instance
const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('[Service Worker] Received background message:', payload);
  
  const notificationTitle = payload.notification.title || 'New Notification';
  const notificationOptions = {
    body: payload.notification.body || 'You have a new message',
    icon: payload.notification.icon || '/icon.png',
    badge: '/badge.png',
    tag: payload.messageId || 'notification',
    requireInteraction: false,
    data: payload.data || {}
  };

  // Show notification
  return self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  console.log('[Service Worker] Notification clicked:', event);
  
  event.notification.close();
  
  // Open or focus the app window
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // If a window is already open, focus it
      for (const client of clientList) {
        if (client.url.includes('localhost') && 'focus' in client) {
          return client.focus();
        }
      }
      // Otherwise, open a new window
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});

console.log('[Service Worker] Firebase messaging service worker loaded');

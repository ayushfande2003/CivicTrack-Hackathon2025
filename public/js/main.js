// Simple client-side JavaScript for CivicTrack

// Mobile menu toggle
document.addEventListener('DOMContentLoaded', function() {
  // Report form GPS functionality
  const gpsButton = document.getElementById('use-gps');
  if (gpsButton) {
    gpsButton.addEventListener('click', function() {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function(position) {
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;
          document.getElementById('location').value = `Lat: ${latitude.toFixed(6)}, Long: ${longitude.toFixed(6)}`;
        }, function(error) {
          console.error('Error getting location:', error);
          alert('Unable to get your location. Please enter it manually.');
        });
      } else {
        alert('Geolocation is not supported by this browser.');
      }
    });
  }
  
  // Form validation
  const reportForm = document.querySelector('.report-form form');
  if (reportForm) {
    reportForm.addEventListener('submit', function(e) {
      const category = document.getElementById('category');
      const description = document.getElementById('description');
      const location = document.getElementById('location');
      
      if (!category.value) {
        alert('Please select a category.');
        e.preventDefault();
        return;
      }
      
      if (!description.value.trim()) {
        alert('Please enter a description.');
        e.preventDefault();
        return;
      }
      
      if (!location.value.trim()) {
        alert('Please enter a location.');
        e.preventDefault();
        return;
      }
    });
  }
  
  // Profile form validation
  const profileForm = document.querySelector('.profile-form');
  if (profileForm) {
    profileForm.addEventListener('submit', function(e) {
      const email = document.getElementById('email');
      
      if (!email.value.trim() || !isValidEmail(email.value)) {
        alert('Please enter a valid email address.');
        e.preventDefault();
        return;
      }
    });
  }
  
  // Simple email validation
  function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  }
  
  // Avatar preview
  const avatarInput = document.getElementById('avatar');
  if (avatarInput) {
    avatarInput.addEventListener('change', function(e) {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
          // Create or update preview image
          let previewImg = document.getElementById('avatar-preview');
          if (!previewImg) {
            previewImg = document.createElement('img');
            previewImg.id = 'avatar-preview';
            previewImg.style.width = '100px';
            previewImg.style.height = '100px';
            previewImg.style.borderRadius = '50%';
            previewImg.style.marginTop = '10px';
            avatarInput.parentNode.appendChild(previewImg);
          }
          previewImg.src = event.target.result;
        };
        reader.readAsDataURL(file);
      }
    });
  }
});

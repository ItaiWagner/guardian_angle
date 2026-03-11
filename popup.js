// Popup script updated for Manifest V3 service worker background.
document.addEventListener("DOMContentLoaded", () => {
  const statusContainer = document.getElementById("status");
  const signalsContainer = document.getElementById("signals");
  const signalsList = document.getElementById("signals-list");

  function renderAnalysis({ score = 0, matches = [] } = {}) {
    if (!statusContainer) return;

    const statusCard = statusContainer.querySelector('.status-card');
    const statusContent = statusContainer.querySelector('.status-content');
    
    if (!statusCard || !statusContent) return;

    // Remove all risk classes
    statusCard.classList.remove('high-risk', 'medium-risk', 'safe', 'loading');

    // Clear signals
    signalsList.innerHTML = '';
    signalsContainer.style.display = 'none';

    if (score >= 5) {
      // High risk
      statusCard.classList.add('high-risk');
      statusContent.innerHTML = `
        <p class="status-text">⚠️ High-Risk Language Detected</p>
        <p class="status-score">Risk Score: ${score}</p>
      `;
      
      // Update icon to warning triangle
      const icon = statusCard.querySelector('.status-icon svg');
      if (icon) {
        icon.innerHTML = `
          <path d="M12 2L2 22h20L12 2z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/>
          <path d="M12 9v4M12 17h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        `;
      }

      // Show signals
      if (matches.length > 0) {
        signalsContainer.style.display = 'block';
        matches.forEach((match, index) => {
          const badge = document.createElement('div');
          badge.className = 'signal-badge high';
          badge.textContent = match.replace(/[\/\^$]/g, '').replace(/i\?$/g, '');
          badge.style.animationDelay = `${index * 0.1}s`;
          signalsList.appendChild(badge);
        });
      }

    } else if (score > 0) {
      // Medium risk
      statusCard.classList.add('medium-risk');
      statusContent.innerHTML = `
        <p class="status-text">⚠️ Some Risk Signals Detected</p>
        <p class="status-score">Risk Score: ${score}</p>
      `;
      
      // Update icon
      const icon = statusCard.querySelector('.status-icon svg');
      if (icon) {
        icon.innerHTML = `
          <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" fill="none"/>
          <path d="M12 8v4M12 16h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        `;
      }

      // Show signals
      if (matches.length > 0) {
        signalsContainer.style.display = 'block';
        matches.forEach((match, index) => {
          const badge = document.createElement('div');
          badge.className = 'signal-badge medium';
          badge.textContent = match.replace(/[\/\^$]/g, '').replace(/i\?$/g, '');
          badge.style.animationDelay = `${index * 0.1}s`;
          signalsList.appendChild(badge);
        });
      }

    } else {
      // Safe
      statusCard.classList.add('safe');
      statusContent.innerHTML = `
        <p class="status-text">✓ No High-Risk Signals Detected</p>
        <p class="status-score">System is monitoring</p>
      `;
      
      // Update icon to checkmark
      const icon = statusCard.querySelector('.status-icon svg');
      if (icon) {
        icon.innerHTML = `
          <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" fill="none"/>
          <path d="M9 12l2 2 4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        `;
      }
    }
  }

  // Show loading state initially
  const statusCard = statusContainer?.querySelector('.status-card');
  if (statusCard) {
    statusCard.classList.add('loading');
  }

  // Ask the service worker for the last analysis. Works in MV3.
  chrome.runtime.sendMessage({ type: "GET_LAST_ANALYSIS" }, (response) => {
    if (chrome.runtime.lastError) {
      // If messaging fails, show a safe default instead of throwing.
      renderAnalysis({});
      return;
    }
    renderAnalysis(response || {});
  });

  // Email configuration
  const emailToggle = document.getElementById('email-toggle');
  const emailInputsContainer = document.getElementById('email-inputs-container');
  const emailDisabledText = document.getElementById('email-disabled-text');
  const contactNameInput = document.getElementById('contact-name-input');
  const emailInput = document.getElementById('email-input');
  const saveEmailBtn = document.getElementById('save-email-btn');
  const emailStatus = document.getElementById('email-status');

  // Load saved email notification settings
  chrome.storage.sync.get(['emailNotificationsEnabled', 'contactEmail', 'contactName'], (result) => {
    const isEnabled = result.emailNotificationsEnabled !== false; // Default to true if not set
    
    // Set toggle state
    emailToggle.checked = isEnabled;
    updateEmailUI(isEnabled);
    
    // Load contact information if available
    if (result.contactName) {
      contactNameInput.value = result.contactName;
    }
    if (result.contactEmail) {
      emailInput.value = result.contactEmail;
      if (isEnabled) {
        emailStatus.textContent = 'Contact information saved';
        emailStatus.className = 'email-status success';
      }
    }
  });

  // Toggle email notifications
  emailToggle.addEventListener('change', (e) => {
    const isEnabled = e.target.checked;
    updateEmailUI(isEnabled);
    
    // Save the toggle state
    chrome.storage.sync.set({ emailNotificationsEnabled: isEnabled }, () => {
      if (isEnabled) {
        emailStatus.textContent = 'Email notifications enabled';
        emailStatus.className = 'email-status success';
        setTimeout(() => {
          emailStatus.textContent = '';
          emailStatus.className = 'email-status';
        }, 2000);
      } else {
        emailStatus.textContent = 'Email notifications disabled';
        emailStatus.className = 'email-status';
        setTimeout(() => {
          emailStatus.textContent = '';
          emailStatus.className = 'email-status';
        }, 2000);
      }
    });
  });

  // Update UI based on toggle state
  function updateEmailUI(isEnabled) {
    if (isEnabled) {
      emailInputsContainer.style.display = 'block';
      emailDisabledText.style.display = 'none';
    } else {
      emailInputsContainer.style.display = 'none';
      emailDisabledText.style.display = 'block';
    }
  }

  // Save contact information
  saveEmailBtn.addEventListener('click', () => {
    const contactName = contactNameInput.value.trim();
    const email = emailInput.value.trim();
    
    if (!email) {
      emailStatus.textContent = 'Please enter an email address';
      emailStatus.className = 'email-status error';
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      emailStatus.textContent = 'Please enter a valid email address';
      emailStatus.className = 'email-status error';
      return;
    }
    
    const dataToSave = {
      contactEmail: email,
      contactName: contactName || 'User',
      emailNotificationsEnabled: true // Ensure enabled when saving
    };
    
    chrome.storage.sync.set(dataToSave, () => {
      emailToggle.checked = true;
      updateEmailUI(true);
      emailStatus.textContent = 'Contact information saved successfully';
      emailStatus.className = 'email-status success';
      setTimeout(() => {
        emailStatus.textContent = '';
        emailStatus.className = 'email-status';
      }, 3000);
    });
  });
});

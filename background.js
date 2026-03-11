// MV3 service worker background: store last analysis and answer popup requests.

// HARDCODED EmailJS Configuration - Replace with your own values
const EMAILJS_CONFIG = {
  publicKey: '4_3IfiNdGrUZNF_2A',      // Replace with your EmailJS Public Key
  serviceId: 'service_2gnejcg',      // Replace with your EmailJS Service ID
  templateId: 'template_s5wh0ym'      // Replace with your EmailJS Template ID
};

let lastAnalysis = { score: 0, matches: [] };
let emailSentForCurrentRisk = false;
let lastRiskHash = '';

// Send email notification when risk is detected
async function sendEmailNotification(analysis, pageUrl) {
  try {
    console.log('[Email] Starting email notification process...');
    const result = await chrome.storage.sync.get(['emailNotificationsEnabled', 'contactEmail', 'contactName']);
    
    // Check if email notifications are enabled
    if (result.emailNotificationsEnabled === false) {
      console.log('[Email] Email notifications are disabled by user');
      return;
    }
    
    const email = result.contactEmail;
    const contactName = result.contactName || 'User';
    
    console.log('[Email] Contact info:', { email, contactName, hasEmail: !!email, enabled: result.emailNotificationsEnabled });
    
    if (!email) {
      console.warn('[Email] Contact email not set - user needs to configure email in popup');
      return;
    }
    
    // Validate hardcoded EmailJS config
    if (!EMAILJS_CONFIG.publicKey || !EMAILJS_CONFIG.serviceId || !EMAILJS_CONFIG.templateId ||
        EMAILJS_CONFIG.publicKey === 'YOUR_PUBLIC_KEY_HERE') {
      console.error('[Email] EmailJS configuration not set in background.js');
      return;
    }
    
    console.log('[Email] EmailJS Config:', {
      hasPublicKey: !!EMAILJS_CONFIG.publicKey,
      hasServiceId: !!EMAILJS_CONFIG.serviceId,
      hasTemplateId: !!EMAILJS_CONFIG.templateId
    });
    
    // Create a hash for this risk detection to avoid duplicate emails
    const riskHash = `${analysis.score}-${analysis.matches.join(',')}-${pageUrl}`;
    if (riskHash === lastRiskHash && emailSentForCurrentRisk) {
      console.log('[Email] Duplicate risk detected, skipping email');
      return; // Already sent email for this risk
    }
    
    console.log('[Email] Sending email via API...');
    // Send email via EmailJS API directly (service workers can't use eval)
    const emailResult = await sendEmailViaAPI(email, contactName, analysis, pageUrl);
    
    if (emailResult.success) {
      lastRiskHash = riskHash;
      emailSentForCurrentRisk = true;
      console.log('[Email] Email notification sent successfully');
    } else {
      console.error('[Email] Failed to send email:', emailResult.error);
    }
    
  } catch (error) {
    console.error('[Email] Exception in sendEmailNotification:', error);
  }
}

// Send email via EmailJS API directly using fetch
async function sendEmailViaAPI(email, contactName, analysis, pageUrl) {
  try {
    const signalNames = analysis.matches.map(match => {
      const cleanMatch = match.replace(/[\/\^$()]/g, '').replace(/i\?$/g, '');
      return cleanMatch.length > 50 ? cleanMatch.substring(0, 47) + '...' : cleanMatch;
    }).join(', ');
    
    const templateParams = {
      to_email: email,
      contact_name: contactName,
      risk_score: analysis.score,
      signals: signalNames || 'None detected',
      page_url: pageUrl || 'Unknown',
      timestamp: new Date().toLocaleString(),
      message: `High-risk language detected with a risk score of ${analysis.score}. Detected signals: ${signalNames || 'None'}. Page URL: ${pageUrl || 'Unknown'}`
    };
    
    console.log('[Email] Template params:', templateParams);
    
    // Validate public key before sending
    if (!EMAILJS_CONFIG.publicKey || EMAILJS_CONFIG.publicKey.trim() === '') {
      console.error('[Email] Public Key is empty!');
      return { success: false, error: 'Public Key is empty. Please check background.js' };
    }
    
    // Trim the public key to remove any whitespace
    const publicKey = EMAILJS_CONFIG.publicKey.trim();
    
    console.log('[Email] Sending request to EmailJS API...');
    console.log('[Email] Config check:', {
      serviceId: EMAILJS_CONFIG.serviceId,
      templateId: EMAILJS_CONFIG.templateId,
      publicKeyLength: publicKey.length,
      publicKeyValue: publicKey
    });
    
    // EmailJS API v1.0 format - using JSON (as per official documentation)
    const requestData = {
      service_id: EMAILJS_CONFIG.serviceId,
      template_id: EMAILJS_CONFIG.templateId,
      user_id: publicKey, // This is the Public Key
      template_params: templateParams
    };
    
    console.log('[Email] Request data:', requestData);
    const requestBody = JSON.stringify(requestData);
    console.log('[Email] Request body (JSON):', requestBody);
    
    // EmailJS API endpoint - using JSON format as per documentation
    const apiUrl = 'https://api.emailjs.com/api/v1.0/email/send';
    console.log('[Email] API URL:', apiUrl);
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: requestBody
    });
    
    const responseText = await response.text();
    console.log('[Email] Response status:', response.status);
    console.log('[Email] Response body:', responseText);
    
    if (response.ok) {
      console.log('[Email] EmailJS API responded successfully');
      return { success: true };
    } else {
      console.error('[Email] EmailJS API error:', response.status, responseText);
      
      // Provide helpful error messages
      if (responseText.includes('Public Key') || responseText.includes('user_id')) {
        console.error('[Email] PUBLIC KEY ISSUE DETECTED!');
        console.error('[Email] Current publicKey value:', publicKey);
        console.error('[Email] IMPORTANT: Service Workers are considered "non-browser" applications!');
        console.error('[Email] Please do the following:');
        console.error('[Email] 1. Go to https://dashboard.emailjs.com/account/security');
        console.error('[Email] 2. Find "Allow EmailJS API for non-browser applications"');
        console.error('[Email] 3. CHECK/ENABLE this option');
        console.error('[Email] 4. Save the settings');
        console.error('[Email] 5. Then test again');
        console.error('[Email]');
        console.error('[Email] Also verify:');
        console.error('[Email] - Public Key in dashboard: https://dashboard.emailjs.com/admin/account');
        console.error('[Email] - Public Key in code matches exactly');
        console.error('[Email] - No extra spaces or quotes around the key');
      }
      return { success: false, error: `API Error ${response.status}: ${responseText}` };
    }
  } catch (error) {
    console.error('[Email] Network/fetch error:', error);
    return { success: false, error: error.message };
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return;

  if (msg.type === "RISK_ANALYSIS") {
    // Payload expected: { score, matches }
    lastAnalysis = msg.payload || { score: 0, matches: [] };

    // Update extension badge for quick visual cue when high-risk detected.
    if (lastAnalysis.score >= 5) {
      chrome.action.setBadgeText({ text: "!" });
      chrome.action.setBadgeBackgroundColor({ color: "#d32f2f" });
      
      // Show browser notification when high-risk pattern is detected
      chrome.notifications.create({
        type: "basic",
        iconUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        title: "⚠️ High-Risk Language Detected",
        message: `Risk score: ${lastAnalysis.score}. Signals detected: ${lastAnalysis.matches.length > 0 ? lastAnalysis.matches.slice(0, 2).join(", ") : "none"}. Click to view details.`,
        priority: 2,
        requireInteraction: true
      });
      
      // Send email notification if configured
      const pageUrl = sender?.tab?.url || sender?.url || 'Unknown';
      sendEmailNotification(lastAnalysis, pageUrl);
      
      // Reset email sent flag after 5 minutes to allow new emails for different risks
      setTimeout(() => {
        emailSentForCurrentRisk = false;
      }, 5 * 60 * 1000);
    } else {
      chrome.action.setBadgeText({ text: "" });
      // Reset email flag when risk score drops
      if (lastAnalysis.score < 5) {
        emailSentForCurrentRisk = false;
        lastRiskHash = '';
      }
    }
    // No async response, return false.
    return false;

  } else if (msg.type === "GET_LAST_ANALYSIS") {
    // Reply synchronously with stored analysis.
    sendResponse(lastAnalysis);
    return false;
  }
});

chrome.runtime.onInstalled.addListener(() => {
  // Ensure badge cleared on install/update.
  chrome.action.setBadgeText({ text: "" });
});

// Handle notification clicks - clear notification when clicked
chrome.notifications.onClicked.addListener((notificationId) => {
  chrome.notifications.clear(notificationId);
  // Note: Cannot programmatically open popup in MV3, user must click extension icon
});

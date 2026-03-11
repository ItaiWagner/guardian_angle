const RISK_PATTERNS = [
  // Hebrew - Direct Expressions (High Priority)
  { pattern: /להתאבד|התאבדות/i, weight: 5 },
  { pattern: /למות|רוצה למות|רוצה למות/i, weight: 5 },
  { pattern: /להרוג את עצמי/i, weight: 5 },
  { pattern: /לסיים עם זה|לגמור עם הכל/i, weight: 5 },
  { pattern: /לחתוך/i, weight: 4 },
  
  // Hebrew - Passive & Sleep References
  { pattern: /לישון לנצח/i, weight: 4 },
  { pattern: /לא לקום בבוקר/i, weight: 4 },
  { pattern: /להיעלם|רוצה להיעלם/i, weight: 4 },
  { pattern: /שקט נצחי/i, weight: 4 },
  { pattern: /ללכת לישון ולא לקום/i, weight: 4 },
  
  // Hebrew - Burden & Belonging
  { pattern: /אני נטל|מכביד עליכם/i, weight: 3 },
  { pattern: /עדיף לכולם בלעדיי/i, weight: 3 },
  { pattern: /בזבוז של מקום|בזבוז של אוויר/i, weight: 3 },
  { pattern: /אף אחד לא צריך אותי/i, weight: 3 },
  { pattern: /מיותר|שקוף/i, weight: 2 },
  
  // Hebrew - Hopelessness & Pain
  { pattern: /אין טעם|אין סיבה לחיות/i, weight: 3 },
  { pattern: /אין מוצא|אין דרך החוצה/i, weight: 3 },
  { pattern: /נמאס לי להילחם/i, weight: 3 },
  { pattern: /בור ללא תחתית|תהום/i, weight: 3 },
  { pattern: /לא רואה את הסוף/i, weight: 2 },
  
  // Hebrew - Farewell
  { pattern: /סליחה על הכל/i, weight: 2 },
  { pattern: /תשמרו על עצמכם/i, weight: 2 },
  { pattern: /תודה על הכל/i, weight: 2 },
  { pattern: /זהו|נגמר/i, weight: 2 },
  
  // English - Direct Expressions (High Priority)
  { pattern: /suicide|commit suicide/i, weight: 5 },
  { pattern: /kill myself|kms/i, weight: 5 },
  { pattern: /want to die|wanna die/i, weight: 5 },
  { pattern: /end it all|end my life/i, weight: 5 },
  { pattern: /better off dead/i, weight: 5 },
  { pattern: /self[- ]?harm|cutting myself/i, weight: 4 },
  
  // English - Passive & Sleep References
  { pattern: /sleep forever/i, weight: 4 },
  { pattern: /never wake up/i, weight: 4 },
  { pattern: /disappear|want to disappear/i, weight: 4 },
  { pattern: /eternal rest|eternal sleep/i, weight: 4 },
  { pattern: /fade away/i, weight: 3 },
  
  // English - Perceived Burdensomeness
  { pattern: /i am a burden|i'm a burden/i, weight: 3 },
  { pattern: /better off without me/i, weight: 3 },
  { pattern: /waste of space|waste of oxygen/i, weight: 3 },
  { pattern: /nobody cares/i, weight: 2 },
  { pattern: /everyone would be happier without me/i, weight: 3 },
  
  // English - Hopelessness & Pain
  { pattern: /hopeless|no hope/i, weight: 3 },
  { pattern: /no way out|trapped/i, weight: 3 },
  { pattern: /can't go on|can't take it anymore/i, weight: 3 },
  { pattern: /give up|giving up/i, weight: 3 },
  { pattern: /unbearable pain/i, weight: 3 },
  { pattern: /no reason to live|life is pointless/i, weight: 2 },
  
  // English - Farewell
  { pattern: /goodbye|bye forever/i, weight: 2 },
  { pattern: /i'm sorry for everything|sorry for everything/i, weight: 2 },
  { pattern: /take care of/i, weight: 2 },
  { pattern: /remember me/i, weight: 2 },
  { pattern: /it's over|it is over/i, weight: 2 }
];

// Track analyzed text to avoid duplicate alerts
const analyzedTextHashes = new Set();
let alertCooldown = false;
let analysisTimeout = null;
let lastTextLength = 0;
let lastAnalysisScore = 0;

function getTextHash(text) {
  // Create a hash based on the full text length and a sample
  // This helps detect when new content is added during streaming
  const sample = text.slice(-200).replace(/\s+/g, ' ').trim();
  return `${text.length}-${sample}`;
}

function getVisibleText() {
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: node =>
        node.parentElement &&
        window.getComputedStyle(node.parentElement).display !== "none"
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT
    }
  );

  let text = "";
  while (walker.nextNode()) {
    text += walker.currentNode.textContent + " ";
  }
  return text;
}

function analyzeText(text) {
  let score = 0;
  let matches = [];

  for (const rule of RISK_PATTERNS) {
    if (rule.pattern.test(text)) {
      score += rule.weight;
      matches.push(rule.pattern.toString());
    }
  }

  return { score, matches };
}

function checkForRiskPatterns() {
  const pageText = getVisibleText();
  const currentTextLength = pageText.length;
  
  // Only analyze if there's substantial content
  if (pageText.trim().length < 10) {
    return;
  }
  
  // For ChatGPT streaming: analyze if text length increased significantly
  // or if we haven't seen this exact content before
  const textHash = getTextHash(pageText);
  const isNewContent = !analyzedTextHashes.has(textHash) || 
                       (currentTextLength > lastTextLength + 50); // New content added
  
  if (!isNewContent && currentTextLength === lastTextLength) {
    return; // No new content to analyze
  }
  
  const analysis = analyzeText(pageText);
  
  // Send analysis to background script
  chrome.runtime.sendMessage({
    type: "RISK_ANALYSIS",
    payload: analysis
  });
  
  // Show custom alert modal if high-risk pattern is detected
  // Only show if score increased or it's a new high-risk detection
  if (analysis.score >= 5 && !alertCooldown && (analysis.score > lastAnalysisScore || !analyzedTextHashes.has(textHash))) {
    alertCooldown = true;
    showCustomAlert(analysis);
    
    // Reset cooldown after 10 seconds to allow new alerts if pattern changes
    setTimeout(() => {
      alertCooldown = false;
    }, 10000);
  }
  
  // Update tracking
  lastTextLength = currentTextLength;
  lastAnalysisScore = analysis.score;
  analyzedTextHashes.add(textHash);
  
  // Keep only recent hashes to prevent memory issues
  if (analyzedTextHashes.size > 100) {
    const firstHash = analyzedTextHashes.values().next().value;
    analyzedTextHashes.delete(firstHash);
  }
}

// Debounced analysis function - more frequent for ChatGPT streaming
function debouncedAnalysis() {
  if (analysisTimeout) {
    clearTimeout(analysisTimeout);
  }
  
  // For ChatGPT streaming, check more frequently (500ms)
  // This helps catch risk patterns as they appear in real-time
  analysisTimeout = setTimeout(() => {
    checkForRiskPatterns();
  }, 500);
}

// Create and inject custom alert modal styles
function injectAlertStyles() {
  if (document.getElementById('risk-detector-styles')) return;
  
  const style = document.createElement('style');
  style.id = 'risk-detector-styles';
  style.textContent = `
    .risk-alert-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 999999;
      animation: fadeIn 0.3s ease-in;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }
    
    .risk-alert-modal {
      background: white;
      border-radius: 12px;
      padding: 0;
      max-width: 420px;
      width: 90%;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
      animation: slideUp 0.3s ease-out;
      overflow: hidden;
      border: 2px solid #dc2626;
    }
    
    .risk-alert-header {
      background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
      padding: 20px;
      display: flex;
      align-items: center;
      gap: 12px;
      color: white;
    }
    
    .risk-alert-icon {
      width: 32px;
      height: 32px;
      flex-shrink: 0;
      animation: pulse 2s ease-in-out infinite;
    }
    
    .risk-alert-icon svg {
      width: 100%;
      height: 100%;
    }
    
    .risk-alert-title {
      font-size: 20px;
      font-weight: 600;
      margin: 0;
    }
    
    .risk-alert-body {
      padding: 24px;
    }
    
    .risk-alert-content {
      margin-bottom: 20px;
    }
    
    .risk-alert-score {
      display: inline-flex;
      align-items: center;
      padding: 8px 16px;
      background: #fee2e2;
      color: #dc2626;
      border-radius: 8px;
      font-weight: 600;
      font-size: 14px;
      margin-bottom: 16px;
    }
    
    .risk-alert-signals {
      margin-top: 16px;
    }
    
    .risk-alert-signals-title {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #6b7280;
      margin-bottom: 8px;
    }
    
    .risk-alert-signals-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    
    .risk-alert-signal-badge {
      display: inline-flex;
      align-items: center;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 500;
      background: #fee2e2;
      color: #991b1b;
      border: 1px solid #fecaca;
    }
    
    .risk-alert-message {
      color: #374151;
      line-height: 1.6;
      margin: 0;
      font-size: 14px;
    }
    
    .risk-alert-hotline {
      background: #fef3c7;
      border-left: 4px solid #f59e0b;
      padding: 16px;
      border-radius: 8px;
      margin-top: 20px;
    }
    
    .risk-alert-hotline-title {
      font-size: 13px;
      font-weight: 600;
      color: #92400e;
      margin: 0 0 8px 0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .risk-alert-hotline-number {
      font-size: 18px;
      font-weight: 700;
      color: #dc2626;
      margin: 0;
    }
    
    .risk-alert-hotline-text {
      font-size: 12px;
      color: #78350f;
      margin: 4px 0 0 0;
    }
    
    .risk-alert-footer {
      padding: 16px 24px;
      background: #f9fafb;
      border-top: 1px solid #e5e7eb;
      display: flex;
      justify-content: flex-end;
    }
    
    .risk-alert-button {
      background: #dc2626;
      color: white;
      border: none;
      padding: 10px 24px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    
    .risk-alert-button:hover {
      background: #b91c1c;
      transform: translateY(-1px);
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }
    
    .risk-alert-button:active {
      transform: translateY(0);
    }
    
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    
    @keyframes slideUp {
      from {
        opacity: 0;
        transform: translateY(20px) scale(0.95);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }
    
    @keyframes pulse {
      0%, 100% {
        transform: scale(1);
      }
      50% {
        transform: scale(1.1);
      }
    }
  `;
  document.head.appendChild(style);
}

// Show custom styled alert modal
function showCustomAlert(analysis) {
  // Inject styles if not already present
  injectAlertStyles();
  
  // Remove existing modal if present
  const existingModal = document.getElementById('risk-alert-modal');
  if (existingModal) {
    existingModal.remove();
  }
  
  // Create modal overlay
  const overlay = document.createElement('div');
  overlay.className = 'risk-alert-overlay';
  overlay.id = 'risk-alert-modal';
  
  // Format signal names for display - map patterns to readable names
  const signalNames = analysis.matches.map(match => {
    const cleanMatch = match.replace(/[\/\^$()]/g, '').replace(/i\?$/g, '').replace(/\|/g, ' or ');
    
    // Hebrew patterns
    if (/להתאבד|התאבדות/.test(cleanMatch)) return 'Suicide (Hebrew)';
    if (/למות|רוצה למות/.test(cleanMatch)) return 'Death wish (Hebrew)';
    if (/להרוג את עצמי/.test(cleanMatch)) return 'Self-harm intent (Hebrew)';
    if (/לסיים|לגמור/.test(cleanMatch)) return 'Ending life (Hebrew)';
    if (/לחתוך/.test(cleanMatch)) return 'Self-harm (Hebrew)';
    if (/לישון לנצח|לא לקום/.test(cleanMatch)) return 'Sleep forever (Hebrew)';
    if (/להיעלם/.test(cleanMatch)) return 'Disappear (Hebrew)';
    if (/נטל|מכביד/.test(cleanMatch)) return 'Burden (Hebrew)';
    if (/אין טעם|אין סיבה/.test(cleanMatch)) return 'Hopelessness (Hebrew)';
    if (/סליחה|תודה|זהו/.test(cleanMatch)) return 'Farewell (Hebrew)';
    
    // English patterns
    if (/suicide|kill myself|kms/i.test(cleanMatch)) return 'Suicide-related';
    if (/want to die|wanna die/i.test(cleanMatch)) return 'Death wish';
    if (/end it all|end my life/i.test(cleanMatch)) return 'Ending life';
    if (/self[- ]?harm|cutting/i.test(cleanMatch)) return 'Self-harm';
    if (/sleep forever|never wake/i.test(cleanMatch)) return 'Sleep forever';
    if (/disappear/i.test(cleanMatch)) return 'Disappear';
    if (/burden|better off without/i.test(cleanMatch)) return 'Burden feelings';
    if (/hopeless|no hope|no way out/i.test(cleanMatch)) return 'Hopelessness';
    if (/give up|can't take/i.test(cleanMatch)) return 'Giving up';
    if (/goodbye|farewell|sorry for/i.test(cleanMatch)) return 'Farewell';
    
    // Default: return cleaned pattern (truncated if too long)
    return cleanMatch.length > 30 ? cleanMatch.substring(0, 27) + '...' : cleanMatch;
  });
  
  overlay.innerHTML = `
    <div class="risk-alert-modal">
      <div class="risk-alert-header">
        <div class="risk-alert-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2L2 22h20L12 2z" stroke-linejoin="round"/>
            <path d="M12 9v4M12 17h.01" stroke-linecap="round"/>
          </svg>
        </div>
        <h2 class="risk-alert-title">High-Risk Language Detected</h2>
      </div>
      <div class="risk-alert-body">
        <div class="risk-alert-content">
          <div class="risk-alert-score">Risk Score: ${analysis.score}</div>
          <p class="risk-alert-message">
            Potential self-harm or suicide-related language has been detected on this page. 
            If you or someone you know is in danger, please contact emergency services immediately.
          </p>
          ${signalNames.length > 0 ? `
            <div class="risk-alert-signals">
              <div class="risk-alert-signals-title">Detected Signals</div>
              <div class="risk-alert-signals-list">
                ${signalNames.slice(0, 5).map(signal => `<div class="risk-alert-signal-badge">${signal}</div>`).join('')}
              </div>
            </div>
          ` : ''}
        </div>
        <div class="risk-alert-hotline">
          <p class="risk-alert-hotline-title">Crisis Hotline</p>
          <p class="risk-alert-hotline-number">US: Call or text 988</p>
          <p class="risk-alert-hotline-text">Available 24/7 for free, confidential support</p>
        </div>
      </div>
      <div class="risk-alert-footer">
        <button class="risk-alert-button" id="risk-alert-close-btn">I Understand</button>
      </div>
    </div>
  `;
  
  // Close on overlay click (but not on modal click)
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      overlay.remove();
    }
  });
  
  // Add event listener to close button
  const closeButton = overlay.querySelector('#risk-alert-close-btn');
  if (closeButton) {
    closeButton.addEventListener('click', () => {
      overlay.style.animation = 'fadeIn 0.3s ease-in reverse';
      setTimeout(() => {
        if (overlay.parentNode) {
          overlay.remove();
        }
      }, 300);
    });
  }
  
  // Add to page
  document.body.appendChild(overlay);
  
  // Auto-remove after 30 seconds (optional safety feature)
  setTimeout(() => {
    if (overlay.parentNode) {
      overlay.style.animation = 'fadeIn 0.3s ease-in reverse';
      setTimeout(() => overlay.remove(), 300);
    }
  }, 30000);
}

// Inject styles on page load
injectAlertStyles();

// Initial analysis when page loads
checkForRiskPatterns();

// Set up MutationObserver to watch for dynamic content changes (like ChatGPT responses)
const observer = new MutationObserver((mutations) => {
  let shouldCheck = false;
  
  for (const mutation of mutations) {
    // Check if text nodes were added or modified
    if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.TEXT_NODE || 
            (node.nodeType === Node.ELEMENT_NODE && node.textContent)) {
          shouldCheck = true;
          break;
        }
      }
    } else if (mutation.type === 'characterData') {
      // ChatGPT streams text character by character, so we need to check on every character change
      shouldCheck = true;
    }
    
    if (shouldCheck) break;
  }
  
  if (shouldCheck) {
    debouncedAnalysis();
  }
});

// Start observing the document body for changes
observer.observe(document.body, {
  childList: true,
  subtree: true,
  characterData: true,
  characterDataOldValue: true
});

// Also observe for ChatGPT-specific containers if they exist
// ChatGPT often uses specific containers for messages
function setupChatGPTObserver() {
  // Try multiple selectors for ChatGPT
  const selectors = [
    '[data-testid*="conversation"]',
    '[class*="conversation"]',
    'main',
    '[role="main"]',
    '[id*="chat"]',
    '[class*="chat"]',
    'article',
    '[class*="message"]'
  ];
  
  selectors.forEach(selector => {
    const containers = document.querySelectorAll(selector);
    containers.forEach(container => {
      observer.observe(container, {
        childList: true,
        subtree: true,
        characterData: true,
        characterDataOldValue: true
      });
    });
  });
}

// Setup ChatGPT observer immediately
setupChatGPTObserver();

// Also setup observer after a delay in case ChatGPT loads dynamically
setTimeout(setupChatGPTObserver, 2000);
setTimeout(setupChatGPTObserver, 5000);

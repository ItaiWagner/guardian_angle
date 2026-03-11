# Guardian Angel Risk Scanner

A Chrome extension that monitors web pages in real-time to detect potential self-harm or suicide-related language, providing immediate alerts and optional email notifications.

## Overview

Guardian Angel Risk Scanner is designed to help identify concerning language patterns on web pages, particularly useful for monitoring conversations on platforms like ChatGPT. When high-risk language is detected, the extension provides visual alerts and can send email notifications to designated contacts.

## Features

### Real-Time Risk Detection
- **Continuous Monitoring**: Automatically scans web page content as it updates
- **ChatGPT Compatible**: Specifically optimized to detect risk patterns in streaming ChatGPT responses
- **Multi-Language Support**: Detects risk patterns in both English and Hebrew
- **Dynamic Content Tracking**: Uses MutationObserver to catch new content without page reloads

### Visual Alerts
- **Browser Notifications**: System notifications when high-risk patterns are detected
- **Custom Alert Modal**: Beautiful, styled popup window on the page with risk details
- **Extension Badge**: Visual indicator on the extension icon when risks are detected
- **Extension Popup**: Detailed risk analysis with color-coded status cards

### Email Notifications (Optional)
- **Automatic Email Alerts**: Sends emails when high-risk patterns are detected
- **Configurable**: Toggle email notifications on/off
- **Contact Management**: Save contact name and email for personalized alerts
- **EmailJS Integration**: Uses EmailJS service for reliable email delivery

### Beautiful UI
- **Modern Design**: shadcn/ui-inspired interface with smooth animations
- **Color-Coded Status**: 
  - Red for high-risk (score ≥ 5)
  - Orange for medium-risk (score > 0)
  - Green for safe (no risk detected)
- **Warning Animations**: Pulsing and shaking effects for high-risk alerts
- **Responsive Layout**: Clean, organized information display

## Installation

### From Source

1. **Download the Extension**

2. **Load in Chrome**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the extension folder

3. **Verify Installation**
   - You should see the Guardian Angel Risk Scanner icon in your extensions toolbar
   - Click the icon to open the popup and verify it's working

## Configuration

### Basic Setup

1. **Open Extension Popup**
   - Click the Guardian Angel icon in your Chrome toolbar

2. **Configure Email Notifications (Optional)**
   - Toggle "Email Notifications" switch to enable/disable
   - If enabled, enter your name and email address
   - Click "Save"

### EmailJS (For Email Notifications)

The extension uses EmailJS to send email notifications. You need to configure this once:

## Usage

### Automatic Detection

The extension works automatically once installed:

1. **Browse Normally**: The extension monitors all web pages you visit
2. **Real-Time Scanning**: Content is analyzed as it appears on the page
3. **Automatic Alerts**: When risk patterns are detected, you'll see:
   - A browser notification
   - A popup modal on the page
   - A badge on the extension icon

### Checking Status

1. **Open Extension Popup**: Click the Guardian Angel icon
2. **View Current Status**: 
   - See the current risk score
   - View detected signals
   - Check if system is monitoring

### Managing Email Notifications

1. **Enable/Disable**: Toggle the "Email Notifications" switch
2. **Update Contact Info**: Enter name and email, then click "Save"
3. **Email Alerts**: When enabled, emails are sent automatically when high-risk patterns (score ≥ 5) are detected

## Risk Patterns Detected

### English Patterns
- **Direct Expressions**: suicide, kill myself, KMS, want to die, end it all
- **Passive References**: sleep forever, never wake up, disappear, eternal rest
- **Burden Feelings**: I am a burden, better off without me, waste of space
- **Hopelessness**: hopeless, no way out, can't go on, give up, unbearable pain
- **Farewell**: goodbye forever, sorry for everything, take care of, it's over

### Hebrew Patterns
- **Direct Expressions**: להתאבד, למות, להרוג את עצמי, לסיים עם זה
- **Passive References**: לישון לנצח, לא לקום בבוקר, להיעלם
- **Burden Feelings**: אני נטל, עדיף לכולם בלעדיי, בזבוז של מקום
- **Hopelessness**: אין טעם, אין מוצא, נמאס לי להילחם
- **Farewell**: סליחה על הכל, תודה על הכל, זהו

## Technical Details

### Architecture
- **Manifest V3**: Uses Chrome Extension Manifest V3
- **Service Worker**: Background script runs as a service worker
- **Content Scripts**: Injected into all web pages for monitoring
- **MutationObserver**: Watches for DOM changes in real-time

### Risk Scoring
- Each detected pattern has a weight (2-5 points)
- Scores are cumulative
- High-risk threshold: Score ≥ 5
- Medium-risk: Score > 0 but < 5
- Safe: Score = 0

### Privacy & Security
- **Local Processing**: All text analysis happens locally in your browser
- **No Data Collection**: No information is sent to external servers (except email notifications if enabled)
- **Chrome Storage**: Contact information stored locally in Chrome sync storage
- **EmailJS**: Only sends emails when explicitly configured and enabled

## Requirements

- **Chrome Browser**: Version 88 or higher
- **Permissions**:
  - `activeTab`: To access current tab content
  - `scripting`: To inject content scripts
  - `notifications`: For browser notifications
  - `storage`: To save user preferences


## Disclaimer

**This tool is not a diagnosis or replacement for professional help.**

- The extension is designed to assist in identifying potential risk patterns
- It should not be used as the sole method of risk assessment
- Always seek professional help if you or someone you know is in danger
- Contact emergency services (911 in US) for immediate threats

## Updates

### Version 0.1.0
- Initial release
- Real-time risk pattern detection
- Multi-language support (English & Hebrew)
- Email notifications via EmailJS
- Beautiful UI with animations
- ChatGPT streaming support

---

**Stay safe. You matter. Help is available.**


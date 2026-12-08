export interface ParsedUserAgentInfo {
  deviceName: string;
  browser: string | null;
  os: string | null;
}

export function parseUserAgentInfo(userAgent: string | null | undefined): ParsedUserAgentInfo {
  if (!userAgent || userAgent.trim().length === 0) {
    return {
      deviceName: 'Unknown device',
      browser: null,
      os: null,
    };
  }

  const ua = userAgent;

  let browser = 'Unknown browser';
  if (ua.includes('Edg/')) {
    browser = 'Microsoft Edge';
  } else if (ua.includes('OPR/') || ua.includes('Opera')) {
    browser = 'Opera';
  } else if (ua.includes('Chrome/') && !ua.includes('Chromium')) {
    browser = 'Google Chrome';
  } else if (ua.includes('Firefox/')) {
    browser = 'Mozilla Firefox';
  } else if (ua.includes('Safari/') && !ua.includes('Chrome/')) {
    browser = 'Apple Safari';
  } else if (ua.includes('curl/')) {
    browser = 'cURL Client';
  } else if (ua.includes('node') || ua.includes('undici')) {
    browser = 'HTTP Client';
  }

  let os = 'Unknown OS';
  if (ua.includes('Windows NT')) {
    os = 'Windows';
  } else if (ua.includes('Mac OS X') || ua.includes('Macintosh')) {
    os = 'macOS';
  } else if (ua.includes('Android')) {
    os = 'Android';
  } else if (ua.includes('iPhone') || ua.includes('iPad')) {
    os = 'iOS';
  } else if (ua.includes('Linux')) {
    os = 'Linux';
  }

  return {
    deviceName: `${browser} on ${os}`,
    browser,
    os,
  };
}

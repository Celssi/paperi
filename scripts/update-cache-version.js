#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Generate timestamp for cache version
const timestamp = new Date().toISOString().replace(/[-:.]/g, '').slice(0, 12);
const projectName = process.argv[2] || 'paperi';
const newCacheName = `${projectName}-${timestamp}`;

// Path to service worker
const swPath = path.join(__dirname, '..', 'public', 'sw.js');

try {
  // Read service worker file
  let swContent = fs.readFileSync(swPath, 'utf8');

  // Update cache name using regex to match any existing cache name
  const cacheNameRegex = /const CACHE_NAME = '[^']+';/;
  const newCacheNameLine = `const CACHE_NAME = '${newCacheName}';`;

  if (cacheNameRegex.test(swContent)) {
    swContent = swContent.replace(cacheNameRegex, newCacheNameLine);

    // Write updated content back
    fs.writeFileSync(swPath, swContent, 'utf8');

    console.log(`✅ Updated cache name to: ${newCacheName}`);
  } else {
    console.error('❌ Could not find CACHE_NAME in service worker');
    process.exit(1);
  }
} catch (error) {
  console.error('❌ Error updating cache version:', error.message);
  process.exit(1);
}

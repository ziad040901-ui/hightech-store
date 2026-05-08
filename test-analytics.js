#!/usr/bin/env node

/**
 * 📋 SECTION 7 - Test Script pour Pipeline Analytics
 * 
 * Usage:
 *   node test-analytics.js [event-name] [optional-param-key=value]
 * 
 * Examples:
 *   node test-analytics.js view_item
 *   node test-analytics.js purchase user_id=123 item_value=99.99
 */

const http = require('http');

function makeRequest(method, path, body) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            body: data ? JSON.parse(data) : null,
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            body: data,
          });
        }
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function main() {
  const args = process.argv.slice(2);
  const eventName = args[0] || 'test_event';

  // Parser additional params
  const params = {};
  for (let i = 1; i < args.length; i++) {
    const [key, value] = args[i].split('=');
    if (key && value) {
      params[key] = isNaN(value) ? value : Number(value);
    }
  }

  console.log('📋 SECTION 7 - Analytics Test Script\n');

  // 1. Check status
  console.log('1️⃣  Checking analytics pipeline status...\n');
  try {
    const statusRes = await makeRequest('GET', '/api/analytics-status');
    if (statusRes.status === 200) {
      const config = statusRes.body.analytics;
      console.log(`   ClickHouse: ${config.clickhouse.status}`);
      console.log(`   GA4: ${config.ga4.status}`);
      console.log(`   Memory: ${config.memory.status}`);
    }
  } catch (error) {
    console.error('   ❌ Connection failed. Is the server running?\n');
    process.exit(1);
  }

  // 2. Record event
  console.log(`\n2️⃣  Recording analytics event...\n`);
  const eventPayload = {
    name: eventName,
    path: '/test',
    url: 'http://localhost:3000/test',
    params,
  };

  console.log(`   Event name: ${eventName}`);
  console.log(`   Params: ${JSON.stringify(params)}`);

  const recordRes = await makeRequest('POST', '/api/analytics', eventPayload);
  if (recordRes.status === 200 && recordRes.body?.ok) {
    console.log(`   ✅ Event recorded successfully`);
  } else {
    console.error(`   ❌ Failed to record event:`, recordRes.body);
  }

  // 3. Get snapshot
  console.log(`\n3️⃣  Getting analytics snapshot...\n`);
  const snapshotRes = await makeRequest('GET', '/api/analytics');
  if (snapshotRes.status === 200 && snapshotRes.body) {
    const { totals, topEvents } = snapshotRes.body;
    console.log(`   Total events: ${totals.events}`);
    console.log(`   Client events: ${totals.sources.client}`);
    console.log(`   Server events: ${totals.sources.server}`);
    console.log(`   \n   Top events:`);
    topEvents.slice(0, 5).forEach((e) => {
      console.log(`     • ${e.name}: ${e.count}`);
    });
  }

  console.log(`\n✅ Test complete!\n`);
  console.log('   API Endpoints:');
  console.log('   • GET  /api/analytics-status  - Pipeline status');
  console.log('   • GET  /api/analytics         - Events snapshot');
  console.log('   • POST /api/analytics         - Record event');
  console.log('   • GET  /analytics             - Dashboard\n');
}

main().catch((error) => {
  console.error('❌ Error:', error.message);
  process.exit(1);
});

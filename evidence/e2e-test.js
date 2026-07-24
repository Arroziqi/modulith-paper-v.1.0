const axios = require('axios');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000/api';
const MODE = process.env.MODE || 'modulith';

const api = axios.create({ baseURL: BASE_URL, validateStatus: () => true });
let TOKEN = '';
let createdIds = {};

function log(step, status, detail = '') {
  const icon = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️';
  console.log(`  ${icon} [${status}] ${step}${detail ? ': ' + detail : ''}`);
}

async function login() {
  const res = await api.post('/login', { username: 'superadmin', password: 'password123' });
  if (res.status === 200 && res.data?.data?.token) {
    TOKEN = res.data.data.token;
    api.defaults.headers['X-API-TOKEN'] = TOKEN;
    log('Login as superadmin', 'PASS', `token=${TOKEN.substring(0,8)}...`);
    return true;
  }
  log('Login', 'FAIL', JSON.stringify(res.data));
  return false;
}

async function testCRUD(resource, { createBody, updateBody, getRoute = null, deleteRoute = null }) {
  const base = `/${resource}`;
  const results = { create: null, get: null, getAll: null, update: null, delete: null };
  let newId = null;

  // GET ALL
  const getAllRes = await api.get(`${base}/getAll`);
  results.getAll = { status: getAllRes.status, ok: getAllRes.status === 200 };
  log(`GET ${base}/getAll`, results.getAll.ok ? 'PASS' : 'FAIL', `${getAllRes.status}`);

  // GET (try id 1)
  const getRes = await api.get(`${base}/get/1`);
  results.get = { status: getRes.status, ok: getRes.status === 200 };
  log(`GET ${base}/get/1`, results.get.ok ? 'PASS' : 'FAIL', `${getRes.status}`);

  // UPDATE (id 1)
  if (updateBody) {
    const updRes = await api.patch(`${base}/update`, updateBody);
    results.update = { status: updRes.status, ok: updRes.status === 200 };
    log(`PATCH ${base}/update`, results.update.ok ? 'PASS' : 'FAIL', `${updRes.status}`);
  }

  // CREATE
  if (createBody) {
    const createRes = await api.post(`${base}/create`, createBody);
    results.create = { status: createRes.status, ok: createRes.status === 200 || createRes.status === 201, body: createRes.data };
    newId = createRes.data?.data?.id || createRes.data?.id;
    log(`POST ${base}/create`, results.create.ok ? 'PASS' : 'FAIL', `${createRes.status} id=${newId}`);
  }

  // DELETE the newly created item
  if (newId) {
    const delRes = await api.delete(`${base}/delete/${newId}`);
    results.delete = { status: delRes.status, ok: delRes.status === 200 };
    log(`DELETE ${base}/delete/${newId}`, results.delete.ok ? 'PASS' : 'FAIL', `${delRes.status}`);
  }

  return results;
}

async function runTests() {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  E2E TEST — ${MODE.toUpperCase()} @ ${BASE_URL}`);
  console.log(`${'='.repeat(60)}\n`);

  if (!await login()) {
    console.log('\n❌ Login gagal, hentikan test');
    return null;
  }

  const report = {
    app: MODE,
    baseUrl: BASE_URL,
    timestamp: new Date().toISOString(),
    summary: { total: 0, passed: 0, failed: 0 },
    resources: {}
  };

  const tests = [
    ['User', { createBody: { username: `e2euser_${Date.now()}`, email: `e2e_${Date.now()}@test.com`, password: 'test123' }, updateBody: { id: 1, username: `updated_${Date.now()}`, password: 'test123' } }],
    ['Admin', { createBody: { noAdmin: `ADM_${Date.now()}`, fullName: 'E2E Admin', userId: 1 }, updateBody: { id: 1, fullName: 'Admin Updated', noAdmin: 'ADM001' } }],
    ['Teacher', { createBody: { fullName: 'E2E Teacher', nip: `${Date.now()}`, accountNumber: '12345678', accountName: 'E2E', bankName: 'BCA', userId: 1 }, updateBody: { id: 1, fullName: 'Teacher Updated', nip: '999999' } }],
    ['Level', { createBody: { level: `E2E Level ${Date.now()}` }, updateBody: { id: 1, level: 'Level Updated' } }],
    ['StudentStatus', { createBody: { status: `E2E Status ${Date.now()}` }, updateBody: { id: 1, status: 'Status Updated' } }],
    ['Day', { createBody: { day: `E2E Day ${Date.now()}` }, updateBody: { id: 1, day: 'Day Updated' } }],
    ['Time', { createBody: { startTime: '07:00', endTime: '08:00' }, updateBody: { id: 1, startTime: '08:00', endTime: '09:00' } }],
    ['BankAccount', { createBody: { accountName: 'E2E Bank', accountNumber: `${Date.now()}`, bankName: 'BNI' }, updateBody: { id: 1, accountName: 'Bank Updated', accountNumber: '111111', bankName: 'BCA' } }],
    ['TransactionType', { createBody: { type: `E2E Type ${Date.now()}` }, updateBody: { id: 1, type: 'Type Updated' } }],
    ['TransactionStatus', { createBody: { status: `E2E Status ${Date.now()}` }, updateBody: { id: 1, status: 'Status Updated' } }],
    ['ClassPrice', { createBody: { price: 999999 }, updateBody: { id: 1, price: 500000 } }],
    ['Batch', { createBody: { batch: `E2E Batch ${Date.now()}`, year: 2025 }, updateBody: { id: 1, batch: 'Batch Updated', year: 2025 } }],
    ['Class', { createBody: { class: `E2E Class ${Date.now()}`, classPriceId: 1 }, updateBody: { id: 1, class: 'Class Updated', classPriceId: 1 } }],
    ['Enrollment', { createBody: { userId: 1, classId: 1 }, updateBody: { id: 1, userId: 1, classId: 1 } }],
    ['Module', { createBody: { classId: 1, module: `E2E Module ${Date.now()}` }, updateBody: { id: 1, classId: 1, module: 'Module Updated' } }],
    ['Component', { createBody: { moduleId: 1, component: `E2E Component ${Date.now()}` }, updateBody: { id: 1, moduleId: 1, component: 'Component Updated' } }],
    ['Task', { createBody: { moduleId: 1, teacherId: 1, task: `E2E Task ${Date.now()}` }, updateBody: { id: 1, moduleId: 1, teacherId: 1, task: 'Task Updated' } }],
    ['Schedule', { createBody: { classId: 1, teacherId: 1, dayId: 1, timeId: 1 }, updateBody: { id: 1, classId: 1, teacherId: 1, dayId: 1, timeId: 1 } }],
    ['Student', { createBody: { fullName: `E2E Student ${Date.now()}`, motivation: 'E2E Test', userId: 1, classId: 1, enrollmentId: 1 }, updateBody: { id: 1, fullName: 'Student Updated', classId: 1 } }],
    ['Score', { createBody: { value: 99, studentId: 1, taskId: 1 }, updateBody: { id: 1, value: 100, studentId: 1, taskId: 1 } }],
    ['Attendance', { createBody: { attendance: 'PRESENT', studentId: 1, scheduleId: 1 }, updateBody: { id: 1, attendance: 'EXCUSED', studentId: 1, scheduleId: 1 } }],
    ['Bill', { createBody: { studentId: 1, bill: 500000, remainBill: 500000, description: 'E2E Bill' }, updateBody: { id: 1, studentId: 1, bill: 600000, remainBill: 300000 } }],
    ['Transaction', { createBody: { bankAccountId: 1, billId: 1, transactionTypeId: 1, transactionStatusId: 1 }, updateBody: { id: 1, bankAccountId: 1, billId: 1, transactionTypeId: 1, transactionStatusId: 1 } }],
  ];

  for (const [resource, opts] of tests) {
    console.log(`\n--- ${resource} ---`);
    const ops = ['create', 'get', 'getAll', 'update', 'delete'];
    try {
      const results = await testCRUD(resource.toLowerCase(), opts);
      report.resources[resource] = results;
      const passCount = Object.values(results).filter(r => r && r.ok).length;
      const totalCount = Object.values(results).filter(r => r !== null).length;
      report.summary.total += totalCount;
      report.summary.passed += passCount;
      report.summary.failed += (totalCount - passCount);
    } catch (err) {
      log(resource, 'FAIL', err.message);
      report.resources[resource] = { error: err.message };
      report.summary.failed += 5;
      report.summary.total += 5;
    }
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log(`  SUMMARY`);
  console.log(`${'='.repeat(60)}`);
  console.log(`  Total: ${report.summary.total}`);
  console.log(`  Passed: ${report.summary.passed}`);
  console.log(`  Failed: ${report.summary.failed}`);
  console.log(`  Rate: ${(report.summary.passed / report.summary.total * 100).toFixed(1)}%`);
  console.log(`${'='.repeat(60)}\n`);

  return report;
}

const outputDir = path.join(__dirname, 'api-testing', MODE);
fs.mkdirSync(outputDir, { recursive: true });

runTests()
  .then(report => {
    if (report) {
      const filePath = path.join(outputDir, 'report.json');
      fs.writeFileSync(filePath, JSON.stringify(report, null, 2));
      console.log(`📄 Report saved to ${filePath}`);
    }
  })
  .catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
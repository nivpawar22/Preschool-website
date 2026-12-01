// ============================================================
// Staff Management Module — Superadmin
// Covers all school staff (Principal, Teachers, Housekeeping, and
// other roles) — not just classroom teachers.
// Covers: Onboarding, HR Letters, Salary Structure, Payroll
// ============================================================

function _escH(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function _genEmpId() {
  var ts = (DB.get().users || []).filter(function(u) { return u.role === 'subadmin' && !u.deleted; });
  var yr = new Date().getFullYear().toString().slice(-2);
  return 'SKI' + yr + String(ts.length + 1).padStart(4, '0');
}
function _empBadge(t) {
  var m = { 'Full-Time':['#dbeafe','#1e40af'], 'Part-Time':['#fef3c7','#92400e'], 'Contract':['#e0e7ff','#3730a3'], 'Intern':['#ecfdf5','#065f46'] };
  var p = m[t] || ['#f1f5f9','#475569'];
  return '<span style="background:'+p[0]+';color:'+p[1]+';padding:2px 9px;border-radius:6px;font-size:11px;font-weight:700">'+(t||'Full-Time')+'</span>';
}
function _fmtMonth(m) {
  if (!m) return '-';
  var names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var p = m.split('-'); return (names[parseInt(p[1])-1]||p[1])+' '+p[0];
}

// Common school staff roles — covers more than just classroom teachers
// (Principal, Housekeeper, etc.), while "Other" keeps any existing or
// future free-text designation from being lost.
var STAFF_ROLES = ['Principal','Vice Principal','Head Teacher','Class Teacher','Assistant Teacher','Housekeeper','Peon / Office Assistant','Accountant','Receptionist','Security Guard','Driver','Nurse','Librarian','Cook / Kitchen Staff'];

// ==================== LIST ====================
function renderTeachers() {
  var user = Session.current();
  if (!user || user.role !== 'superadmin') { renderLogin(); return; }
  var data = DB.get();
  var all = (data.users || []).filter(function(u) { return u.role === 'subadmin' && !u.deleted; });
  var af = window._tchFilter || 'All';
  var filtered = all.filter(function(t) {
    var active = t.active !== false && t.employmentStatus !== 'Resigned' && t.employmentStatus !== 'Terminated';
    if (af === 'Active') return active;
    if (af === 'Inactive') return !active;
    if (af === 'Probation') return t.employmentStatus === 'Probation';
    if (af === 'Contract') return t.employmentType === 'Contract';
    return true;
  });

  var stats = [
    ['Total Staff', all.length, '#e0e7ff','#0F2050','fa-users'],
    ['Active', all.filter(function(t){return t.active!==false&&t.employmentStatus!=='Resigned';}).length,'#d1fae5','#065f46','fa-check-circle'],
    ['On Probation', all.filter(function(t){return t.employmentStatus==='Probation';}).length,'#fef3c7','#92400e','fa-hourglass-half'],
    ['Contract', all.filter(function(t){return t.employmentType==='Contract';}).length,'#dbeafe','#1e40af','fa-file-signature'],
  ];

  var rows = filtered.map(function(t) {
    var cls = (data.classes||[]).find(function(c){return c.teacherId===t.id;});
    var active = t.active!==false && t.employmentStatus!=='Resigned' && t.employmentStatus!=='Terminated';
    var esl = t.employmentStatus==='Probation'?'Probation':(!active?(t.employmentStatus||'Inactive'):'Active');
    var esbg = esl==='Active'?'#d1fae5':esl==='Probation'?'#fef3c7':'#fee2e2';
    var esc = esl==='Active'?'#065f46':esl==='Probation'?'#92400e':'#991b1b';
    return '<tr style="border-bottom:1px solid #f1f5f9;cursor:pointer;transition:background 0.15s" onmouseenter="this.style.background=\'#f8fafc\'" onmouseleave="this.style.background=\'\'" onclick="openTeacherDetail(\''+t.id+'\')">'+
      '<td style="padding:12px"><div style="display:flex;align-items:center;gap:10px">'+
        '<div style="width:38px;height:38px;border-radius:50%;background:'+(t.avatar||'#10b981')+';display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:900;color:#fff;flex-shrink:0">'+(t.name||'T').charAt(0).toUpperCase()+'</div>'+
        '<div><div style="font-weight:700;color:#0F2050">'+_escH(t.name)+'</div><div style="font-size:11px;color:#94a3b8">'+(cls?cls.name:(t.email||'—'))+'</div></div>'+
      '</div></td>'+
      '<td style="padding:12px;color:#475569;font-family:monospace;font-size:12px;font-weight:600">'+_escH(t.employeeId||'—')+'</td>'+
      '<td style="padding:12px;color:#64748b">'+_escH(t.designation||'Staff')+'</td>'+
      '<td style="padding:12px">'+_empBadge(t.employmentType||'Full-Time')+'</td>'+
      '<td style="padding:12px;color:#64748b">'+(t.joiningDate?formatDate(t.joiningDate):'—')+'</td>'+
      '<td style="padding:12px;text-align:right;font-weight:700;color:#374151">₹'+parseFloat(t.baseSalary||0).toLocaleString('en-IN')+'</td>'+
      '<td style="padding:12px;text-align:center"><span style="background:'+esbg+';color:'+esc+';padding:3px 10px;border-radius:6px;font-size:11px;font-weight:700">'+esl+'</span></td>'+
      '<td style="padding:12px;text-align:center" onclick="event.stopPropagation()">'+
        '<button class="btn btn-primary btn-sm" onclick="_tchQuickActions(\''+t.id+'\')" title="Actions"><i class="fas fa-ellipsis-v"></i> Actions</button>'+
      '</td>'+
    '</tr>';
  }).join('');

  var content = '<div>'+
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px">'+
      stats.map(function(s){
        return '<div style="background:'+s[2]+';border-radius:14px;padding:16px;display:flex;align-items:center;gap:12px">'+
          '<div style="width:42px;height:42px;border-radius:12px;background:rgba(0,0,0,0.08);display:flex;align-items:center;justify-content:center"><i class="fas '+s[4]+'" style="color:'+s[3]+';font-size:18px"></i></div>'+
          '<div><div style="font-size:24px;font-weight:900;color:'+s[3]+'">'+s[1]+'</div>'+
          '<div style="font-size:10px;font-weight:700;text-transform:uppercase;color:'+s[3]+'">'+s[0]+'</div></div>'+
        '</div>';
      }).join('')+
    '</div>'+
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:12px">'+
      '<div style="display:flex;gap:6px;flex-wrap:wrap">'+
        ['All','Active','Inactive','Probation','Contract'].map(function(f){
          return '<button class="btn btn-sm '+(f===af?'btn-primary':'btn-secondary')+'" onclick="_tchSetFilter(\''+f+'\')">'+f+'</button>';
        }).join('')+
      '</div>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
        (function(){
          var pendingPCR = (DB.getProfileChangeRequests ? DB.getProfileChangeRequests() : []).filter(function(r){ return r.status === 'Pending'; }).length;
          var pendingACR = (DB.getAttendanceCorrectionRequests ? DB.getAttendanceCorrectionRequests() : []).filter(function(r){ return r.status === 'Pending'; }).length;
          var pendingDocR = (DB.getHRDocumentRequests ? DB.getHRDocumentRequests() : []).filter(function(r){ return r.status === 'Pending'; }).length;
          var pendingResign = (DB.getResignationRecords ? DB.getResignationRecords() : []).filter(function(r){ return r.status === 'Pending'; }).length;
          var totalPending = pendingPCR + pendingACR + pendingDocR + pendingResign;
          var badge = totalPending > 0 ? '<span style="background:#ef4444;color:#fff;border-radius:50%;font-size:10px;font-weight:800;padding:1px 5px;margin-left:4px">'+totalPending+'</span>' : '';
          return '<button class="btn btn-secondary" onclick="openStaffRequestsInbox()" title="Staff Requests"><i class="fas fa-inbox"></i> Requests'+badge+'</button>';
        })() +
        '<button class="btn btn-secondary" onclick="openHolidayManagement()" title="Manage Holidays"><i class="fas fa-calendar-alt"></i> Holidays</button>'+
        '<button class="btn btn-secondary" onclick="openAttendanceReport(null)" title="Attendance Report"><i class="fas fa-chart-bar"></i> Attendance</button>'+
        '<button class="btn btn-secondary" onclick="openLeaveTypeConfig()" title="Configure Leave Types"><i class="fas fa-sliders-h"></i> Leave Config</button>'+
        '<button class="btn btn-primary" onclick="openTeacherOnboarding(null)"><i class="fas fa-user-plus"></i> Add Staff</button>'+
      '</div>'+
    '</div>'+
    (filtered.length===0
      ? '<div style="background:#fff;border-radius:16px;padding:60px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.06)"><i class="fas fa-users" style="font-size:42px;color:#cbd5e1;display:block;margin-bottom:12px"></i><div style="color:#64748b;font-size:15px;font-weight:600">No staff found</div><div style="color:#94a3b8;font-size:13px;margin-top:6px">Click "Add Staff" to start onboarding.</div></div>'
      : '<div style="background:#fff;border-radius:16px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06);overflow-x:auto">'+
          '<table style="width:100%;border-collapse:collapse;font-size:13px;min-width:740px">'+
            '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
              '<th style="text-align:left;padding:12px;color:#64748b;font-weight:700">Employee</th>'+
              '<th style="text-align:left;padding:12px;color:#64748b;font-weight:700">Emp ID</th>'+
              '<th style="text-align:left;padding:12px;color:#64748b;font-weight:700">Designation</th>'+
              '<th style="text-align:left;padding:12px;color:#64748b;font-weight:700">Type</th>'+
              '<th style="text-align:left;padding:12px;color:#64748b;font-weight:700">Joining</th>'+
              '<th style="text-align:right;padding:12px;color:#64748b;font-weight:700">CTC</th>'+
              '<th style="text-align:center;padding:12px;color:#64748b;font-weight:700">Status</th>'+
              '<th style="text-align:center;padding:12px;color:#64748b;font-weight:700">Actions</th>'+
            '</tr></thead>'+
            '<tbody>'+rows+'</tbody>'+
          '</table></div>')
    +'</div>';

  renderLayout('teachers', content, 'Staff Management', 'Staff');
}
window._tchSetFilter = function(f) { window._tchFilter = f; renderTeachers(); };

// ==================== DETAIL MODAL ====================
window.openTeacherDetail = function(teacherId) {
  var data = DB.get();
  var t = (data.users||[]).find(function(u){return u.id===teacherId;});
  if (!t) return;
  var cls = (data.classes||[]).find(function(c){return c.teacherId===t.id;});
  var salStructs = DB.getSalaryStructures(teacherId);
  var latestStruct = salStructs[0] || {};
  var hrLetters = DB.getHRLetters(teacherId);
  var salPayments = DB.getSalaryPayments(teacherId);

  function row(label, val) {
    return '<div style="padding:8px 0;border-bottom:1px solid #f1f5f9;display:flex;gap:8px">'+
      '<span style="min-width:180px;font-size:12px;color:#64748b;font-weight:600">'+label+'</span>'+
      '<span style="font-size:13px;color:#374151;font-weight:600">'+(val||'<span style="color:#94a3b8">—</span>')+'</span>'+
    '</div>';
  }

  var activeStruct = latestStruct.id ? latestStruct : null;
  var letterTypeBadge = {'Offer Letter':'#dbeafe:#1e40af','Appointment Letter':'#d1fae5:#065f46','Probation Confirmation':'#fef3c7:#92400e','Promotion Letter':'#e0e7ff:#3730a3','Increment Letter':'#ecfdf5:#15803d','Experience Letter':'#fce7f3:#9d174d','Relieving Letter':'#fee2e2:#991b1b'};

  var actDate = t.active!==false && t.employmentStatus!=='Resigned' && t.employmentStatus!=='Terminated';
  var esLabel = t.employmentStatus==='Probation'?'Probation':(!actDate?(t.employmentStatus||'Inactive'):'Active');
  var esBg = esLabel==='Active'?'#d1fae5':esLabel==='Probation'?'#fef3c7':'#fee2e2';
  var esColor = esLabel==='Active'?'#065f46':esLabel==='Probation'?'#92400e':'#991b1b';

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'tch-detail-modal';
  overlay.innerHTML = '<div class="modal" style="max-width:760px;width:calc(100% - 24px);max-height:90vh;display:flex;flex-direction:column;padding:0">'+

    // Header
    '<div style="padding:20px 24px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;gap:16px;flex-shrink:0">'+
      '<div style="width:56px;height:56px;border-radius:50%;background:'+(t.avatar||'#10b981')+';display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:900;color:#fff;flex-shrink:0">'+(t.name||'T').charAt(0).toUpperCase()+'</div>'+
      '<div style="flex:1">'+
        '<div style="font-size:18px;font-weight:900;color:#0F2050">'+_escH(t.name)+'</div>'+
        '<div style="font-size:13px;color:#64748b">'+_escH(t.designation||'Teacher')+(t.employeeId?' &nbsp;|&nbsp; <code style="background:#f1f5f9;padding:1px 6px;border-radius:4px;font-size:11px">'+_escH(t.employeeId)+'</code>':'')+'</div>'+
      '</div>'+
      '<span style="background:'+esBg+';color:'+esColor+';padding:4px 12px;border-radius:8px;font-size:12px;font-weight:700">'+esLabel+'</span>'+
      '<button class="btn btn-secondary btn-sm" onclick="document.getElementById(\'tch-detail-modal\').remove()"><i class="fas fa-times"></i></button>'+
    '</div>'+

    // Tab bar
    '<div style="display:flex;border-bottom:2px solid #e2e8f0;overflow-x:auto;flex-shrink:0;padding:0 24px;background:#fff" id="tch-det-tabs">'+
      ['Profile','Documents','Education','Bank','Employment','HR Letters','Payroll'].map(function(tab,i){
        return '<button onclick="_tchDetTab('+i+')" id="tch-det-tab-'+i+'" style="padding:10px 14px;font-size:12px;font-weight:700;border:none;cursor:pointer;background:none;color:'+(i===0?'#10b981':'#64748b')+';border-bottom:'+(i===0?'2px solid #10b981':'2px solid transparent')+';margin-bottom:-2px;white-space:nowrap;transition:color 0.2s">'+tab+'</button>';
      }).join('')+
    '</div>'+

    // Content
    '<div style="overflow-y:auto;padding:20px 24px;flex:1">'+

      // Profile tab
      '<div id="tch-det-0">'+
        row('Full Name', _escH(t.name))+
        row('Employee ID', _escH(t.employeeId))+
        row('Gender', t.gender)+
        row('Date of Birth', t.dob ? formatDate(t.dob) : '')+
        row('Mobile', _escH(t.phone||t.mobile))+
        row('Email', _escH(t.email))+
        row('Blood Group', t.bloodGroup)+
        row('Marital Status', t.maritalStatus)+
        row('Current Address', _escH(t.currentAddress||t.address))+
        row('Permanent Address', _escH(t.permanentAddress))+
        row('Emergency Contact', _escH(t.emergencyContactName) + (t.emergencyContactPhone ? ' — ' + _escH(t.emergencyContactPhone) : ''))+
      '</div>'+

      // Documents tab
      '<div id="tch-det-1" style="display:none">'+
        row('Aadhaar No.', _escH(t.aadhaarNo))+
        row('PAN No.', _escH(t.panNo))+
        row('Passport No.', _escH(t.passportNo))+
        row('Driving License', _escH(t.drivingLicenseNo))+
        '<div style="margin-top:16px;padding:14px;background:#f8fafc;border-radius:10px;border:1px dashed #cbd5e1;font-size:12px;color:#64748b">'+
          '<i class="fas fa-info-circle" style="margin-right:6px"></i>Physical document scans can be attached via the Edit profile.</div>'+
      '</div>'+

      // Education tab
      '<div id="tch-det-2" style="display:none">'+
        row('SSC (10th)', _escH(t.qualSSC))+
        row('HSC (12th)', _escH(t.qualHSC))+
        row('Graduation', _escH(t.qualGraduation))+
        row('B.Ed. / D.Ed. / NTT / Montessori', _escH(t.qualBEd))+
        row('Other Certifications', _escH(t.qualOther))+
        row('Experience Summary', _escH(t.experienceSummary))+
      '</div>'+

      // Bank tab
      '<div id="tch-det-3" style="display:none">'+
        row('Account Holder', _escH(t.bankAccountHolder))+
        row('Bank Name', _escH(t.bankName))+
        row('Account Number', _escH(t.bankAccount))+
        row('IFSC Code', _escH(t.ifsc))+
        row('UPI ID', _escH(t.upiId))+
        (function(){
          var qr = (t.documents||[]).find(function(d){return d.type==='UPI QR Code';});
          return row('UPI QR Code', qr ? '<img src="/r2/'+qr.r2Key+'" style="width:100px;height:100px;object-fit:contain;border:1px solid #e2e8f0;border-radius:8px;background:#fff" alt="UPI QR Code">' : '<span style="color:#94a3b8">Not uploaded</span>');
        })()+
      '</div>'+

      // Employment tab
      '<div id="tch-det-4" style="display:none">'+
        row('Joining Date', t.joiningDate ? formatDate(t.joiningDate) : '')+
        row('Designation', _escH(t.designation))+
        row('Department', _escH(t.department))+
        row('Class Assigned', cls ? _escH(cls.name) : (t.assignedClass||''))+
        row('Employment Type', _empBadge(t.employmentType||'Full-Time'))+
        row('Employment Status', '<span style="background:'+esBg+';color:'+esColor+';padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700">'+esLabel+'</span>')+
        row('Probation Period', t.probationPeriod ? t.probationPeriod + ' months' : '')+
        row('Confirmation Date', t.confirmationDate ? formatDate(t.confirmationDate) : '')+
        row('Base Salary', t.baseSalary ? '₹' + parseFloat(t.baseSalary).toLocaleString('en-IN') + ' / month' : '')+
      '</div>'+

      // HR Letters tab
      '<div id="tch-det-5" style="display:none">'+
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin-bottom:20px">'+
          ['Offer Letter','Appointment Letter','Probation Confirmation','Promotion Letter','Increment Letter','Experience Letter','Relieving Letter'].map(function(ltype){
            var p = (letterTypeBadge[ltype]||'#f1f5f9:#475569').split(':');
            var icon = {'Offer Letter':'fa-envelope-open-text','Appointment Letter':'fa-user-check','Probation Confirmation':'fa-check-circle','Promotion Letter':'fa-arrow-up','Increment Letter':'fa-chart-line','Experience Letter':'fa-certificate','Relieving Letter':'fa-sign-out-alt'}[ltype]||'fa-file-alt';
            return '<button onclick="generateHRLetter(\''+teacherId+'\',\''+ltype+'\')" style="padding:14px;border:2px solid '+p[0]+';border-radius:12px;background:'+p[0]+';cursor:pointer;text-align:left;transition:box-shadow 0.2s" onmouseenter="this.style.boxShadow=\'0 4px 12px rgba(0,0,0,0.1)\'" onmouseleave="this.style.boxShadow=\'none\'">'+
              '<i class="fas '+icon+'" style="color:'+p[1]+';font-size:20px;display:block;margin-bottom:8px"></i>'+
              '<div style="font-size:12px;font-weight:700;color:'+p[1]+'">'+ltype+'</div>'+
              '<div style="font-size:10px;color:'+p[1]+';opacity:0.7;margin-top:2px">Generate & Print</div>'+
            '</button>';
          }).join('')+
        '</div>'+
        (hrLetters.length > 0
          ? '<h4 style="font-size:13px;font-weight:800;color:#0F2050;margin:0 0 12px">Generated Letters</h4>'+
            '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px">'+
              '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
                '<th style="text-align:left;padding:8px 10px;color:#64748b;font-weight:700">Type</th>'+
                '<th style="text-align:left;padding:8px 10px;color:#64748b;font-weight:700">Date</th>'+
                '<th style="text-align:center;padding:8px 10px;color:#64748b;font-weight:700">Action</th>'+
              '</tr></thead>'+
              '<tbody>'+
                hrLetters.map(function(l){
                  return '<tr style="border-bottom:1px solid #f1f5f9">'+
                    '<td style="padding:8px 10px;font-weight:600;color:#374151">'+_escH(l.type)+'</td>'+
                    '<td style="padding:8px 10px;color:#64748b">'+formatDate(l.createdAt)+'</td>'+
                    '<td style="padding:8px 10px;text-align:center">'+
                      '<button class="btn btn-secondary btn-sm" onclick="generateHRLetter(\''+teacherId+'\',\''+_escH(l.type)+'\')"><i class="fas fa-print"></i> Re-print</button>'+
                      ' <button class="btn btn-danger btn-sm" onclick="_deleteHRLetter(\''+l.id+'\',\''+teacherId+'\')"><i class="fas fa-trash"></i></button>'+
                    '</td>'+
                  '</tr>';
                }).join('')+
              '</tbody></table></div>'
          : '<div style="text-align:center;color:#94a3b8;padding:20px;font-size:13px">No letters generated yet</div>')+
      '</div>'+

      // Payroll tab
      '<div id="tch-det-6" style="display:none">'+
        (activeStruct
          ? '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:16px;margin-bottom:16px">'+
              '<div style="font-size:12px;font-weight:700;color:#065f46;text-transform:uppercase;margin-bottom:10px">Current Salary Structure <span style="font-size:11px;font-weight:600;color:#94a3b8">(effective '+formatDate(activeStruct.effectiveFrom)+')</span></div>'+
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px">'+
                [['Basic Salary','basicSalary'],['HRA','hra'],['Conveyance','conveyance'],['Special Allowance','specialAllowance'],['Bonus/Incentive','bonus']].map(function(f){
                  return '<div><span style="color:#64748b;font-weight:600">'+f[0]+':</span> <strong>₹'+parseFloat(activeStruct[f[1]]||0).toLocaleString('en-IN')+'</strong></div>';
                }).join('')+
                '<div style="grid-column:1/-1;border-top:1px solid #bbf7d0;margin-top:4px;padding-top:8px"><span style="color:#064e3b;font-weight:700">Gross: ₹'+parseFloat(activeStruct.grossSalary||0).toLocaleString('en-IN')+'</span> &nbsp;|&nbsp; '+
                  '<span style="color:#ef4444;font-weight:600">Deductions: ₹'+parseFloat(activeStruct.totalDeductions||0).toLocaleString('en-IN')+'</span> &nbsp;|&nbsp; '+
                  '<span style="color:#10b981;font-weight:800;font-size:14px">Net: ₹'+parseFloat(activeStruct.netSalary||0).toLocaleString('en-IN')+'</span></div>'+
              '</div>'+
            '</div>'
          : '<div style="background:#fef3c7;border:1px solid #fcd34d;border-radius:10px;padding:14px;margin-bottom:16px;font-size:13px;color:#92400e"><i class="fas fa-exclamation-triangle" style="margin-right:6px"></i>No salary structure defined yet.</div>')+
        '<div style="display:flex;gap:8px;margin-bottom:16px">'+
          '<button class="btn btn-primary btn-sm" onclick="openTeacherSalary(\''+teacherId+'\')"><i class="fas fa-edit"></i> Set Salary Structure</button>'+
          '<button class="btn btn-secondary btn-sm" onclick="openAccPayrollForTeacher(\''+teacherId+'\')"><i class="fas fa-money-check-alt"></i> Process Monthly Pay</button>'+
        '</div>'+
        (salPayments.length > 0
          ? '<h4 style="font-size:13px;font-weight:800;color:#0F2050;margin:0 0 10px">Payment History <span style="font-weight:400;color:#94a3b8;font-size:11px">(Super Admin can delete any record here)</span></h4>'+
            '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px">'+
              '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
                '<th style="text-align:left;padding:8px 10px;color:#64748b;font-weight:700">Month</th>'+
                '<th style="text-align:right;padding:8px 10px;color:#64748b;font-weight:700">Gross</th>'+
                '<th style="text-align:right;padding:8px 10px;color:#64748b;font-weight:700">Deductions</th>'+
                '<th style="text-align:right;padding:8px 10px;color:#64748b;font-weight:700">Net Pay</th>'+
                '<th style="text-align:left;padding:8px 10px;color:#64748b;font-weight:700">Mode</th>'+
                '<th style="text-align:center;padding:8px 10px;color:#64748b;font-weight:700">Status</th>'+
                '<th style="text-align:center;padding:8px 10px;color:#64748b;font-weight:700">Action</th>'+
              '</tr></thead>'+
              '<tbody>'+salPayments.map(function(p){
                var isPaid = (p.status||'Pending') === 'Paid';
                var statusBadge = isPaid
                  ? '<span style="background:#d1fae5;color:#065f46;padding:2px 8px;border-radius:6px;font-size:10px;font-weight:700">Paid</span>'
                  : '<span style="background:#fef3c7;color:#92400e;padding:2px 8px;border-radius:6px;font-size:10px;font-weight:700">Pending</span>';
                var proofBadge = p.proofSubmitted ? ' <i class="fas fa-receipt" style="color:#10b981" title="Payment proof submitted"></i>' : '';
                return '<tr style="border-bottom:1px solid #f1f5f9">'+
                  '<td style="padding:8px 10px;font-weight:700;color:#374151">'+_fmtMonth(p.month)+'</td>'+
                  '<td style="padding:8px 10px;text-align:right;color:#374151">₹'+parseFloat(p.baseSalary||0).toLocaleString('en-IN')+'</td>'+
                  '<td style="padding:8px 10px;text-align:right;color:#ef4444">₹'+parseFloat(p.deductions||0).toLocaleString('en-IN')+'</td>'+
                  '<td style="padding:8px 10px;text-align:right;font-weight:800;color:#10b981">₹'+parseFloat(p.netAmount||0).toLocaleString('en-IN')+'</td>'+
                  '<td style="padding:8px 10px;color:#64748b">'+(p.paymentMode||'Bank')+'</td>'+
                  '<td style="padding:8px 10px;text-align:center">'+statusBadge+proofBadge+'</td>'+
                  '<td style="padding:8px 10px;text-align:center"><button class="btn btn-danger btn-sm" onclick="_deleteSalaryPaymentAdmin(\''+p.id+'\',\''+teacherId+'\')" title="Delete"><i class="fas fa-trash"></i></button></td>'+
                '</tr>';
              }).join('')+
              '</tbody></table></div>'
          : '<div style="text-align:center;color:#94a3b8;padding:20px;font-size:13px">No salary payments recorded yet</div>')+
      '</div>'+

    '</div>'+

    // Footer
    '<div style="padding:14px 24px;border-top:1px solid #e2e8f0;display:flex;justify-content:flex-end;gap:8px;flex-shrink:0">'+
      '<button class="btn btn-secondary" onclick="document.getElementById(\'tch-detail-modal\').remove()">Close</button>'+
      '<button class="btn btn-primary" onclick="document.getElementById(\'tch-detail-modal\').remove();openTeacherOnboarding(\''+teacherId+'\')"><i class="fas fa-edit"></i> Edit Profile</button>'+
    '</div>'+
  '</div>';

  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
};

window._tchDetTab = function(idx) {
  for (var i = 0; i < 7; i++) {
    var sec = document.getElementById('tch-det-'+i);
    var btn = document.getElementById('tch-det-tab-'+i);
    if (sec) sec.style.display = i === idx ? '' : 'none';
    if (btn) { btn.style.color = i===idx ? '#10b981' : '#64748b'; btn.style.borderBottom = i===idx ? '2px solid #10b981' : '2px solid transparent'; }
  }
};

window._deleteHRLetter = function(lid, teacherId) {
  confirmDialog('Delete this letter record?', function() {
    DB.deleteHRLetter(lid);
    document.getElementById('tch-detail-modal').remove();
    openTeacherDetail(teacherId);
  });
};

window.openAccPayrollForTeacher = function(teacherId) {
  document.getElementById('tch-detail-modal').remove();
  accProcessSalary(teacherId);
};

// ==================== ONBOARDING DOC UPLOAD HELPERS ====================
function _tobDocWidget(docType, label, existingDocs, acceptOverride) {
  var docs = existingDocs || [];
  var existing = docs.find(function(d) { return d.type === docType; });
  var domKey = docType.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');
  var accept = acceptOverride || 'image/*,application/pdf';
  var chooseLabel = acceptOverride === 'image/*' ? 'Choose image...' : 'Choose PDF or image...';
  var previewHtml;
  if (existing) {
    var viewLink = existing.r2Key
      ? ' &nbsp;<a href="/r2/'+existing.r2Key+'" target="_blank" style="color:#065f46;font-size:10px;font-weight:700;text-decoration:underline">[view]</a>'
      : (existing.fileData ? ' &nbsp;<a href="'+existing.fileData+'" target="_blank" style="color:#065f46;font-size:10px;font-weight:700;text-decoration:underline">[view]</a>' : '');
    previewHtml = '<div id="tob-prev-'+domKey+'" style="display:flex;align-items:center;gap:6px;padding:5px 8px;background:#d1fae5;border-radius:6px;font-size:11px;font-weight:700;color:#065f46">'+
      '<i class="fas fa-check-circle"></i>&nbsp;'+_escH(existing.name||label)+viewLink+
      '&nbsp;<button type="button" onclick="_tobRemoveDoc(\''+domKey+'\',\''+docType+'\')" style="margin-left:auto;background:none;border:none;cursor:pointer;color:#991b1b;font-size:12px" title="Remove"><i class="fas fa-times-circle"></i></button>'+
      '</div>';
  } else {
    previewHtml = '<div id="tob-prev-'+domKey+'" style="display:none"></div>';
  }
  return '<div>'+
    '<label class="form-label" style="font-size:12px">'+_escH(label)+'</label>'+
    '<div style="border:1.5px dashed #cbd5e1;border-radius:8px;padding:8px 10px;background:#fafbfc;display:flex;flex-direction:column;gap:6px">'+
      previewHtml+
      '<label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:12px;color:#475569;margin:0">'+
        '<i class="fas fa-paperclip" style="color:#6366f1;font-size:13px;flex-shrink:0"></i>'+
        '<span id="tob-label-'+domKey+'" style="flex:1">'+( existing ? 'Replace file...' : chooseLabel)+'</span>'+
        '<input type="file" id="tob-doc-'+domKey+'" accept="'+accept+'" onchange="_tobDocSelect(\''+domKey+'\',\''+docType+'\',this)" style="display:none">'+
      '</label>'+
    '</div>'+
  '</div>';
}

window._tobDocSelect = function(domKey, docType, inputEl) {
  var file = inputEl.files[0];
  if (!file) return;
  if (file.size > 10 * 1024 * 1024) { alert('File must be under 10MB.'); inputEl.value = ''; return; }

  var prev = document.getElementById('tob-prev-' + domKey);
  var lbl  = document.getElementById('tob-label-' + domKey);
  if (prev) {
    prev.style.cssText = 'display:flex;align-items:center;gap:6px;padding:5px 8px;background:#fef3c7;border-radius:6px;font-size:11px;font-weight:700;color:#92400e';
    prev.innerHTML = '<i class="fas fa-spinner" style="animation:spin 1s linear infinite"></i>&nbsp;Uploading '+_escH(file.name)+'...';
  }
  if (lbl) lbl.textContent = 'Uploading...';

  var formData = new FormData();
  formData.append('file', file);
  var _tok = localStorage.getItem('sk_session_token');
  fetch('/api/upload?folder=teacher-docs', { method: 'POST', headers: _tok ? {'Authorization':'Bearer '+_tok} : {}, body: formData })
    .then(function(r){ return r.json(); })
    .then(function(res) {
      if (res.error) throw new Error(res.error);
      if (!window._tobPendingDocs) window._tobPendingDocs = {};
      window._tobPendingDocs[docType] = { name: file.name, r2Key: res.key, uploadedAt: new Date().toISOString() };
      if (prev) {
        prev.style.cssText = 'display:flex;align-items:center;gap:6px;padding:5px 8px;background:#d1fae5;border-radius:6px;font-size:11px;font-weight:700;color:#065f46';
        prev.innerHTML = '<i class="fas fa-check-circle"></i>&nbsp;'+_escH(file.name)+
          ' &nbsp;<a href="/r2/'+res.key+'" target="_blank" style="color:#065f46;font-size:10px;text-decoration:underline">[view]</a>'+
          '&nbsp;<button type="button" onclick="_tobRemoveDoc(\''+domKey+'\',\''+docType+'\')" style="margin-left:auto;background:none;border:none;cursor:pointer;color:#991b1b;font-size:12px"><i class="fas fa-times-circle"></i></button>';
      }
      if (lbl) lbl.textContent = 'Replace file...';
    })
    .catch(function(err) {
      if (prev) {
        prev.style.cssText = 'display:flex;align-items:center;gap:6px;padding:5px 8px;background:#fee2e2;border-radius:6px;font-size:11px;font-weight:700;color:#991b1b';
        prev.innerHTML = '<i class="fas fa-times-circle"></i>&nbsp;Upload failed: '+_escH(err.message||'Check connection');
      }
      if (lbl) lbl.textContent = 'Choose PDF or image...';
      inputEl.value = '';
    });
};

window._tobRemoveDoc = function(domKey, docType) {
  if (!window._tobRemovedDocs) window._tobRemovedDocs = [];
  if (!window._tobPendingDocs) window._tobPendingDocs = {};
  if (window._tobRemovedDocs.indexOf(docType) === -1) window._tobRemovedDocs.push(docType);
  var pending = window._tobPendingDocs[docType];
  if (pending && pending.r2Key) {
    var _delTok = localStorage.getItem('sk_session_token');
    fetch('/api/upload', { method: 'DELETE', headers: Object.assign({'Content-Type':'application/json'}, _delTok ? {'Authorization':'Bearer '+_delTok} : {}), body: JSON.stringify({ key: pending.r2Key }) });
  }
  delete window._tobPendingDocs[docType];
  var prev = document.getElementById('tob-prev-' + domKey);
  if (prev) { prev.style.display = 'none'; prev.innerHTML = ''; }
  var inp = document.getElementById('tob-doc-' + domKey);
  if (inp) inp.value = '';
  var lbl = document.getElementById('tob-label-' + domKey);
  if (lbl) lbl.textContent = 'Choose PDF or image...';
};

// ==================== ONBOARDING MODAL ====================
window.openTeacherOnboarding = function(teacherId) {
  var isEdit = !!teacherId;
  window._tobPendingDocs = {};
  window._tobRemovedDocs = [];
  var data = DB.get();
  var t = isEdit ? ((data.users||[]).find(function(u){return u.id===teacherId;}) || {}) : {};
  var empId = isEdit ? (t.employeeId||'') : _genEmpId();
  var today = new Date().toISOString().split('T')[0];
  var classes = data.classes || [];
  var classOpts = '<option value="">None</option>' + classes.map(function(c){return '<option value="'+c.id+'"'+(t.assignedClass===c.id?' selected':'')+'>'+_escH(c.name)+'</option>';}).join('');
  var adminUsers = (data.users||[]).filter(function(u){return u.role==='superadmin';});
  var mgrOpts = '<option value="">—</option>' + adminUsers.map(function(u){return '<option value="'+u.id+'"'+(t.reportingManager===u.id?' selected':'')+'>'+_escH(u.name)+'</option>';}).join('');

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'tch-onboard-modal';
  overlay.innerHTML = '<div class="modal" style="max-width:820px;width:calc(100% - 24px);max-height:92vh;display:flex;flex-direction:column;padding:0">'+

    '<div class="modal-header" style="flex-shrink:0;padding:16px 24px">'+
      '<h3 class="modal-title"><i class="fas fa-user-plus" style="color:#10b981;margin-right:8px"></i>'+(isEdit?'Edit Staff Profile':'Staff Onboarding')+' <span style="font-size:12px;color:#94a3b8;font-weight:600;margin-left:8px">'+empId+'</span></h3>'+
      '<button class="btn btn-secondary btn-sm" onclick="document.getElementById(\'tch-onboard-modal\').remove()"><i class="fas fa-times"></i></button>'+
    '</div>'+

    '<div style="display:flex;gap:0;border-bottom:2px solid #e2e8f0;overflow-x:auto;flex-shrink:0;padding:0 24px" id="tob-tabs">'+
      ['Personal','Documents','Education','Bank','Employment'].map(function(s,i){
        return '<button id="tob-tab-'+i+'" onclick="_tobTab('+i+')" style="padding:10px 14px;font-size:12px;font-weight:700;border:none;cursor:pointer;background:none;color:'+(i===0?'#10b981':'#64748b')+';border-bottom:'+(i===0?'2px solid #10b981':'2px solid transparent')+';margin-bottom:-2px;white-space:nowrap">'+s+'</button>';
      }).join('')+
    '</div>'+

    '<div style="overflow-y:auto;padding:20px 24px;flex:1">'+

      // ---- PERSONAL ----
      '<div id="tob-sec-0">'+
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">'+
          '<div><label class="form-label">Full Name *</label><input id="tob-name" class="form-control" type="text" value="'+_escH(t.name||'')+'"/></div>'+
          '<div><label class="form-label">Employee ID</label><input id="tob-empid" class="form-control" type="text" value="'+_escH(empId)+'"/></div>'+
          '<div><label class="form-label">Gender</label><select id="tob-gender" class="form-control">'+
            '<option value="">Select</option>'+['Male','Female','Other'].map(function(g){return '<option value="'+g+'"'+(t.gender===g?' selected':'')+'>'+g+'</option>';}).join('')+
          '</select></div>'+
          '<div><label class="form-label">Date of Birth</label><input id="tob-dob" class="form-control" type="date" value="'+(t.dob||'')+'"/></div>'+
          '<div><label class="form-label">Mobile Number *</label><input id="tob-mobile" class="form-control" type="text" value="'+_escH(t.phone||t.mobile||'')+'"/></div>'+
          '<div><label class="form-label">Email Address</label><input id="tob-email" class="form-control" type="email" value="'+_escH(t.email||'')+'"/></div>'+
          '<div><label class="form-label">Blood Group</label><select id="tob-blood" class="form-control">'+
            '<option value="">Select</option>'+['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(function(g){return '<option value="'+g+'"'+(t.bloodGroup===g?' selected':'')+'>'+g+'</option>';}).join('')+
          '</select></div>'+
          '<div><label class="form-label">Marital Status</label><select id="tob-marital" class="form-control">'+
            '<option value="">Select</option>'+['Single','Married','Divorced','Widowed'].map(function(m){return '<option value="'+m+'"'+(t.maritalStatus===m?' selected':'')+'>'+m+'</option>';}).join('')+
          '</select></div>'+
          '<div style="grid-column:1/-1"><label class="form-label">Current Address</label><textarea id="tob-curr" class="form-control" rows="2">'+_escH(t.currentAddress||t.address||'')+'</textarea></div>'+
          '<div style="grid-column:1/-1"><label class="form-label">Permanent Address <label style="font-size:11px;font-weight:400;cursor:pointer;margin-left:8px"><input type="checkbox" id="tob-same" onchange="_tobSameAddr()"/> Same as current</label></label><textarea id="tob-perm" class="form-control" rows="2">'+_escH(t.permanentAddress||'')+'</textarea></div>'+
          '<div><label class="form-label">Emergency Contact Name</label><input id="tob-ecn" class="form-control" type="text" value="'+_escH(t.emergencyContactName||'')+'"/></div>'+
          '<div><label class="form-label">Emergency Contact Phone</label><input id="tob-ecp" class="form-control" type="text" value="'+_escH(t.emergencyContactPhone||'')+'" placeholder="+91-98000-00000"/></div>'+
          (isEdit
            ? '<div><label class="form-label">Username (login)</label><input class="form-control" type="text" value="'+_escH(t.username||'')+'" readonly style="background:#f8fafc;color:#64748b"/></div>'+
              '<div><label class="form-label">New Password <span style="font-weight:400;color:#94a3b8">(optional)</span></label><input id="tob-pass" class="form-control" type="password" placeholder="Leave blank to keep"/></div>'
            : '<div><label class="form-label">Username *</label><input id="tob-uname" class="form-control" type="text" placeholder="Login username"/></div>'+
              '<div><label class="form-label">Password *</label><input id="tob-pass" class="form-control" type="password" placeholder="Login password"/></div>')+
        '</div>'+
      '</div>'+

      // ---- DOCUMENTS ----
      '<div id="tob-sec-1" style="display:none">'+
        '<div style="margin-bottom:14px;padding:10px 14px;background:#eff6ff;border-radius:8px;border:1px solid #bfdbfe;font-size:12px;color:#1e40af">'+
          '<i class="fas fa-shield-alt" style="margin-right:6px"></i>Enter reference numbers and attach scanned copies (PDF or image, max 5MB each). Uploaded files are saved with the teacher record.'+
        '</div>'+
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">'+
          '<div><label class="form-label">Aadhaar Card Number <span style="color:#ef4444">*</span></label><input id="tob-aadhaar" class="form-control" type="text" value="'+_escH(t.aadhaarNo||'')+'" placeholder="XXXX XXXX XXXX"/></div>'+
          _tobDocWidget('Aadhaar Card','Upload Aadhaar Card',t.documents)+
          '<div><label class="form-label">PAN Card Number</label><input id="tob-pan" class="form-control" type="text" value="'+_escH(t.panNo||'')+'" placeholder="ABCDE1234F"/></div>'+
          _tobDocWidget('PAN Card','Upload PAN Card',t.documents)+
          '<div><label class="form-label">Passport Number <span style="font-size:11px;font-weight:400;color:#94a3b8">(Optional)</span></label><input id="tob-passport" class="form-control" type="text" value="'+_escH(t.passportNo||'')+'" placeholder="e.g. J1234567"/></div>'+
          _tobDocWidget('Passport','Upload Passport',t.documents)+
          '<div><label class="form-label">Driving License <span style="font-size:11px;font-weight:400;color:#94a3b8">(Optional)</span></label><input id="tob-dl" class="form-control" type="text" value="'+_escH(t.drivingLicenseNo||'')+'" placeholder="License number"/></div>'+
          _tobDocWidget('Driving License','Upload Driving License',t.documents)+
        '</div>'+
      '</div>'+

      // ---- EDUCATION ----
      '<div id="tob-sec-2" style="display:none">'+
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">'+
          '<div><label class="form-label">SSC (10th) — Board &amp; Year</label><input id="tob-ssc" class="form-control" type="text" value="'+_escH(t.qualSSC||'')+'" placeholder="e.g. Maharashtra Board, 2010"/></div>'+
          '<div><label class="form-label">HSC (12th) — Board &amp; Year</label><input id="tob-hsc" class="form-control" type="text" value="'+_escH(t.qualHSC||'')+'" placeholder="e.g. Maharashtra Board, 2012"/></div>'+
          '<div><label class="form-label">Graduation — Degree / University / Year</label><input id="tob-grad" class="form-control" type="text" value="'+_escH(t.qualGraduation||'')+'" placeholder="e.g. B.A., Pune University, 2015"/></div>'+
          '<div><label class="form-label">B.Ed. / D.Ed. / NTT / Montessori</label><input id="tob-bed" class="form-control" type="text" value="'+_escH(t.qualBEd||'')+'" placeholder="e.g. B.Ed., SNDT, 2016"/></div>'+
          '<div style="grid-column:1/-1"><label class="form-label">Other Certifications</label><textarea id="tob-othcert" class="form-control" rows="2" placeholder="CTET, TET, CPR, etc.">'+_escH(t.qualOther||'')+'</textarea></div>'+
          '<div style="grid-column:1/-1"><label class="form-label">Previous Work Experience</label><textarea id="tob-exp" class="form-control" rows="3" placeholder="School names, duration, roles...">'+_escH(t.experienceSummary||'')+'</textarea></div>'+
        '</div>'+
        '<div style="margin-top:18px;border-top:1px solid #e2e8f0;padding-top:16px">'+
          '<div style="font-size:13px;font-weight:700;color:#374151;margin-bottom:12px">'+
            '<i class="fas fa-folder-open" style="color:#6366f1;margin-right:6px"></i>Certificate &amp; Document Uploads'+
          '</div>'+
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">'+
            _tobDocWidget('SSC Certificate','SSC Marksheet / Certificate',t.documents)+
            _tobDocWidget('HSC Certificate','HSC Marksheet / Certificate',t.documents)+
            _tobDocWidget('Graduation Certificate','Graduation Degree / Certificate',t.documents)+
            _tobDocWidget('Teaching Certificate','B.Ed. / D.Ed. / NTT Certificate',t.documents)+
            '<div style="grid-column:1/-1">'+_tobDocWidget('Experience Letters','Experience Letters (Previous Employers)',t.documents)+'</div>'+
          '</div>'+
        '</div>'+
      '</div>'+

      // ---- BANK ----
      '<div id="tob-sec-3" style="display:none">'+
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">'+
          '<div><label class="form-label">Account Holder Name</label><input id="tob-holder" class="form-control" type="text" value="'+_escH(t.bankAccountHolder||t.name||'')+'"/></div>'+
          '<div><label class="form-label">Bank Name</label><input id="tob-bank" class="form-control" type="text" value="'+_escH(t.bankName||'')+'" placeholder="e.g. HDFC Bank, SBI"/></div>'+
          '<div><label class="form-label">Account Number</label><input id="tob-accno" class="form-control" type="text" value="'+_escH(t.bankAccount||'')+'" placeholder="XXXXXXXXXXXX"/></div>'+
          '<div><label class="form-label">IFSC Code</label><input id="tob-ifsc" class="form-control" type="text" value="'+_escH(t.ifsc||'')+'" placeholder="e.g. HDFC0001234"/></div>'+
          '<div><label class="form-label">UPI ID (Optional)</label><input id="tob-upi" class="form-control" type="text" value="'+_escH(t.upiId||'')+'" placeholder="mobile@upi"/></div>'+
          '<div>'+_tobDocWidget('Cancelled Cheque','Cancelled Cheque / Bank Passbook',t.documents)+'</div>'+
          '<div>'+_tobDocWidget('UPI QR Code','Upload UPI QR Code (Image) — shown in Staff Payroll for scan-to-pay',t.documents,'image/*')+'</div>'+
        '</div>'+
      '</div>'+

      // ---- EMPLOYMENT ----
      '<div id="tob-sec-4" style="display:none">'+
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">'+
          '<div><label class="form-label">Joining Date *</label><input id="tob-joining" class="form-control" type="date" value="'+(t.joiningDate||today)+'"/></div>'+
          '<div><label class="form-label">Role / Designation</label>'+
            '<select id="tob-desig" class="form-control" onchange="_tobToggleCustomDesig()">'+
              STAFF_ROLES.map(function(r){return '<option value="'+r+'"'+((t.designation||'Class Teacher')===r?' selected':'')+'>'+r+'</option>';}).join('')+
              '<option value="__other__"'+(STAFF_ROLES.indexOf(t.designation||'Class Teacher')===-1?' selected':'')+'>Other (specify)</option>'+
            '</select>'+
            '<input id="tob-desig-other" class="form-control" type="text" style="margin-top:8px'+(STAFF_ROLES.indexOf(t.designation||'Class Teacher')===-1?'':';display:none')+'" value="'+(STAFF_ROLES.indexOf(t.designation||'Class Teacher')===-1?_escH(t.designation||''):'')+'" placeholder="Enter custom role/designation"/>'+
          '</div>'+
          '<div><label class="form-label">Department</label><input id="tob-dept" class="form-control" type="text" value="'+_escH(t.department||'')+'" placeholder="e.g. Pre-Primary, Primary"/></div>'+
          '<div><label class="form-label">Class Assigned</label><select id="tob-class" class="form-control">'+classOpts+'</select></div>'+
          '<div><label class="form-label">Reporting Manager</label><select id="tob-mgr" class="form-control">'+mgrOpts+'</select></div>'+
          '<div><label class="form-label">Employment Type</label><select id="tob-emptype" class="form-control">'+
            ['Full-Time','Part-Time','Contract','Intern'].map(function(et){return '<option value="'+et+'"'+((t.employmentType||'Full-Time')===et?' selected':'')+'>'+et+'</option>';}).join('')+
          '</select></div>'+
          '<div><label class="form-label">Employment Status</label><select id="tob-empstatus" class="form-control">'+
            ['Active','Probation','Resigned','Terminated'].map(function(s){return '<option value="'+s+'"'+((t.employmentStatus||'Active')===s?' selected':'')+'>'+s+'</option>';}).join('')+
          '</select></div>'+
          '<div><label class="form-label">Probation Period (months)</label><input id="tob-probation" class="form-control" type="number" min="0" max="24" value="'+(t.probationPeriod||6)+'"/></div>'+
          '<div><label class="form-label">Confirmation Date</label><input id="tob-confdate" class="form-control" type="date" value="'+(t.confirmationDate||'')+'"/></div>'+
          '<div><label class="form-label">Base Monthly Salary (₹)</label><input id="tob-salary" class="form-control" type="number" min="0" step="0.01" value="'+(t.baseSalary||'')+'"/></div>'+
          '<div><label class="form-label">Attendance Device Employee Code <span style="font-size:11px;font-weight:400;color:#94a3b8">(eTimeOffice Empcode)</span></label><input id="tob-etimecode" class="form-control" type="text" value="'+_escH(t.etimeofficeEmpcode||'')+'" placeholder="e.g. 0001"/></div>'+
        '</div>'+
      '</div>'+

    '</div>'+

    '<div class="modal-footer" style="padding:16px 24px;display:flex;justify-content:flex-end;gap:10px;flex-shrink:0;border-top:1px solid #e2e8f0">'+
      '<button class="btn btn-secondary" onclick="document.getElementById(\'tch-onboard-modal\').remove()">Cancel</button>'+
      '<button class="btn btn-success" onclick="_saveTeacherOnboarding('+(teacherId?'\''+teacherId+'\'':'null')+')"><i class="fas fa-save"></i> '+(isEdit?'Save Changes':'Complete Onboarding')+'</button>'+
    '</div>'+
  '</div>';

  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
};

window._tobTab = function(idx) {
  for (var i = 0; i < 5; i++) {
    var sec = document.getElementById('tob-sec-'+i);
    var btn = document.getElementById('tob-tab-'+i);
    if (sec) sec.style.display = i === idx ? '' : 'none';
    if (btn) { btn.style.color = i===idx?'#10b981':'#64748b'; btn.style.borderBottom = i===idx?'2px solid #10b981':'2px solid transparent'; }
  }
};
window._tobToggleCustomDesig = function() {
  var sel = document.getElementById('tob-desig');
  var other = document.getElementById('tob-desig-other');
  if (sel && other) other.style.display = sel.value === '__other__' ? '' : 'none';
};
window._tobSameAddr = function() {
  if (document.getElementById('tob-same').checked) {
    document.getElementById('tob-perm').value = document.getElementById('tob-curr').value;
  }
};

window._saveTeacherOnboarding = function(teacherId) {
  if (teacherId === 'null' || teacherId === 'undefined') teacherId = null;
  var isEdit = !!teacherId;
  var name = (document.getElementById('tob-name').value||'').trim();
  var mobile = (document.getElementById('tob-mobile').value||'').trim();
  var joining = document.getElementById('tob-joining').value;
  if (!name) { showToast('Full name is required', 'error'); _tobTab(0); return; }
  if (!mobile) { showToast('Mobile number is required', 'error'); _tobTab(0); return; }
  if (!joining) { showToast('Joining date is required', 'error'); _tobTab(4); return; }

  var updates = {
    name: name,
    employeeId: (document.getElementById('tob-empid').value||'').trim() || _genEmpId(),
    gender: document.getElementById('tob-gender').value,
    dob: document.getElementById('tob-dob').value,
    phone: mobile,
    mobile: mobile,
    email: (document.getElementById('tob-email').value||'').trim(),
    bloodGroup: document.getElementById('tob-blood').value,
    maritalStatus: document.getElementById('tob-marital').value,
    currentAddress: (document.getElementById('tob-curr').value||'').trim(),
    permanentAddress: (document.getElementById('tob-perm').value||'').trim(),
    address: (document.getElementById('tob-curr').value||'').trim(),
    emergencyContactName: (document.getElementById('tob-ecn').value||'').trim(),
    emergencyContactPhone: (document.getElementById('tob-ecp').value||'').trim(),
    aadhaarNo: (document.getElementById('tob-aadhaar').value||'').trim(),
    panNo: (document.getElementById('tob-pan').value||'').trim(),
    passportNo: (document.getElementById('tob-passport').value||'').trim(),
    drivingLicenseNo: (document.getElementById('tob-dl').value||'').trim(),
    qualSSC: (document.getElementById('tob-ssc').value||'').trim(),
    qualHSC: (document.getElementById('tob-hsc').value||'').trim(),
    qualGraduation: (document.getElementById('tob-grad').value||'').trim(),
    qualBEd: (document.getElementById('tob-bed').value||'').trim(),
    qualOther: (document.getElementById('tob-othcert').value||'').trim(),
    experienceSummary: (document.getElementById('tob-exp').value||'').trim(),
    bankAccountHolder: (document.getElementById('tob-holder').value||'').trim(),
    bankName: (document.getElementById('tob-bank').value||'').trim(),
    bankAccount: (document.getElementById('tob-accno').value||'').trim(),
    ifsc: (document.getElementById('tob-ifsc').value||'').trim(),
    upiId: (document.getElementById('tob-upi').value||'').trim(),
    joiningDate: joining,
    designation: (function() {
      var sel = (document.getElementById('tob-desig').value||'').trim();
      if (sel === '__other__') return (document.getElementById('tob-desig-other').value||'').trim() || 'Class Teacher';
      return sel || 'Class Teacher';
    })(),
    department: (document.getElementById('tob-dept').value||'').trim(),
    assignedClass: document.getElementById('tob-class').value,
    reportingManager: document.getElementById('tob-mgr').value,
    employmentType: document.getElementById('tob-emptype').value,
    employmentStatus: document.getElementById('tob-empstatus').value,
    probationPeriod: parseInt(document.getElementById('tob-probation').value) || 0,
    confirmationDate: document.getElementById('tob-confdate').value,
    baseSalary: parseFloat(document.getElementById('tob-salary').value) || 0,
    etimeofficeEmpcode: (document.getElementById('tob-etimecode').value||'').trim(),
  };

  var pass = document.getElementById('tob-pass') ? document.getElementById('tob-pass').value : '';
  if (pass) updates.password = pass;

  // Merge uploaded documents
  var dbData = DB.get();
  var tCurrent = isEdit ? ((dbData.users||[]).find(function(u){ return u.id===teacherId; })||{}) : {};
  var existingDocs = (tCurrent.documents || []).slice();
  var pendingDocs = window._tobPendingDocs || {};
  var removedDocs = window._tobRemovedDocs || [];
  existingDocs = existingDocs.filter(function(d){ return removedDocs.indexOf(d.type) === -1; });
  Object.keys(pendingDocs).forEach(function(docType) {
    existingDocs = existingDocs.filter(function(d){ return d.type !== docType; });
    var pd = pendingDocs[docType];
    // Store r2Key reference — never store raw fileData to avoid D1 SQLITE_TOOBIG
    existingDocs.push({ type: docType, name: pd.name, r2Key: pd.r2Key, uploadedAt: pd.uploadedAt });
  });
  updates.documents = existingDocs;
  window._tobPendingDocs = {};
  window._tobRemovedDocs = [];

  if (isEdit) {
    DB.updateUser(teacherId, updates);
    // Update class assignment
    var data = DB.get();
    if (updates.assignedClass) {
      (data.classes||[]).forEach(function(c) {
        if (c.id === updates.assignedClass) c.teacherId = teacherId;
        else if (c.teacherId === teacherId) c.teacherId = null;
      });
      DB.commit();
    }
    document.getElementById('tch-onboard-modal').remove();
    showToast('Teacher profile updated!', 'success');
    renderTeachers();
  } else {
    // Create new subadmin user
    var uname = document.getElementById('tob-uname') ? (document.getElementById('tob-uname').value||'').trim() : '';
    if (!uname) { showToast('Username is required', 'error'); _tobTab(0); return; }
    if (!pass) { showToast('Password is required for new teacher', 'error'); _tobTab(0); return; }
    var data = DB.get();
    if ((data.users||[]).find(function(u){return u.username===uname;})) {
      showToast('Username already exists', 'error'); _tobTab(0); return;
    }
    var newId = 'u_tch_' + Date.now();
    updates.id = newId;
    updates.role = 'subadmin';
    updates.username = uname;
    updates.password = pass;
    updates.active = true;
    updates.deleted = false;
    updates.createdAt = new Date().toISOString();
    updates.avatar = '#' + ['10b981','3b82f6','8b5cf6','f59e0b','ef4444','06b6d4'][Math.floor(Math.random()*6)];
    updates.permissions = { students: true, attendance: true, grades: true, growth: true, activities: true, syllabus: true, announcements: true, leaves: true };
    if (!data.users) data.users = [];
    data.users.push(updates);
    // Assign class
    if (updates.assignedClass) {
      (data.classes||[]).forEach(function(c) {
        if (c.id === updates.assignedClass) c.teacherId = newId;
      });
    }
    DB.commit();
    document.getElementById('tch-onboard-modal').remove();
    showToast('Teacher onboarded successfully!', 'success');
    renderTeachers();
  }
};

// ==================== HR LETTERS ====================
window.openTeacherLetters = function(teacherId) {
  var data = DB.get();
  var t = (data.users||[]).find(function(u){return u.id===teacherId;});
  if (!t) return;
  var letters = DB.getHRLetters(teacherId);
  var letterTypes = ['Offer Letter','Appointment Letter','Probation Confirmation','Promotion Letter','Increment Letter','Experience Letter','Relieving Letter'];
  var icons = {'Offer Letter':'fa-envelope-open-text','Appointment Letter':'fa-user-check','Probation Confirmation':'fa-check-circle','Promotion Letter':'fa-arrow-up','Increment Letter':'fa-chart-line','Experience Letter':'fa-certificate','Relieving Letter':'fa-sign-out-alt'};
  var colors = {'Offer Letter':['#dbeafe','#1e40af'],'Appointment Letter':['#d1fae5','#065f46'],'Probation Confirmation':['#fef3c7','#92400e'],'Promotion Letter':['#e0e7ff','#3730a3'],'Increment Letter':['#ecfdf5','#15803d'],'Experience Letter':['#fce7f3','#9d174d'],'Relieving Letter':['#fee2e2','#991b1b']};

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'tch-letters-modal';
  overlay.innerHTML = '<div class="modal" style="max-width:700px;width:calc(100% - 24px);max-height:88vh;display:flex;flex-direction:column;padding:0">'+
    '<div class="modal-header" style="flex-shrink:0;padding:16px 24px">'+
      '<h3 class="modal-title"><i class="fas fa-file-contract" style="color:#8b5cf6;margin-right:8px"></i>HR Letters — '+_escH(t.name)+'</h3>'+
      '<button class="btn btn-secondary btn-sm" onclick="document.getElementById(\'tch-letters-modal\').remove()"><i class="fas fa-times"></i></button>'+
    '</div>'+
    '<div style="overflow-y:auto;padding:20px 24px;flex:1">'+
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;margin-bottom:24px">'+
        letterTypes.map(function(lt){
          var c = colors[lt]||['#f1f5f9','#475569'];
          return '<button onclick="generateHRLetter(\''+teacherId+'\',\''+lt+'\')" style="padding:16px;border:2px solid '+c[0]+';border-radius:12px;background:'+c[0]+';cursor:pointer;text-align:center;transition:box-shadow 0.2s" onmouseenter="this.style.boxShadow=\'0 4px 14px rgba(0,0,0,0.1)\'" onmouseleave="this.style.boxShadow=\'none\'">'+
            '<i class="fas '+(icons[lt]||'fa-file-alt')+'" style="color:'+c[1]+';font-size:22px;display:block;margin-bottom:8px"></i>'+
            '<div style="font-size:12px;font-weight:700;color:'+c[1]+'">'+lt+'</div>'+
          '</button>';
        }).join('')+
      '</div>'+
      (letters.length > 0
        ? '<h4 style="font-size:13px;font-weight:800;color:#0F2050;margin:0 0 12px"><i class="fas fa-history" style="margin-right:6px"></i>Generated Letters</h4>'+
          '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">'+
            '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
              '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Letter Type</th>'+
              '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Generated On</th>'+
              '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Actions</th>'+
            '</tr></thead><tbody>'+
              letters.map(function(l){
                return '<tr style="border-bottom:1px solid #f1f5f9">'+
                  '<td style="padding:10px 12px;font-weight:600;color:#374151">'+_escH(l.type)+'</td>'+
                  '<td style="padding:10px 12px;color:#64748b">'+formatDate(l.createdAt)+'</td>'+
                  '<td style="padding:10px 12px;text-align:center">'+
                    '<button class="btn btn-secondary btn-sm" onclick="generateHRLetter(\''+teacherId+'\',\''+_escH(l.type)+'\')"><i class="fas fa-print"></i> Print</button> '+
                    '<button class="btn btn-danger btn-sm" onclick="_delHRLetterFromModal(\''+l.id+'\',\''+teacherId+'\')"><i class="fas fa-trash"></i></button>'+
                  '</td>'+
                '</tr>';
              }).join('')+
            '</tbody></table></div>'
        : '<div style="text-align:center;color:#94a3b8;padding:24px;font-size:13px">No letters generated yet for this teacher</div>')+
    '</div>'+
    '<div style="padding:14px 24px;border-top:1px solid #e2e8f0;display:flex;justify-content:flex-end;flex-shrink:0">'+
      '<button class="btn btn-secondary" onclick="document.getElementById(\'tch-letters-modal\').remove()">Close</button>'+
    '</div>'+
  '</div>';
  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
};

window._delHRLetterFromModal = function(lid, teacherId) {
  confirmDialog('Delete this letter record?', function() {
    DB.deleteHRLetter(lid);
    document.getElementById('tch-letters-modal').remove();
    openTeacherLetters(teacherId);
  });
};

// ==================== SHARED LETTERHEAD ====================
// Returns complete CSS + header HTML for all printed/exported documents.
// Matches the official SuperKids India Preschool letterhead design.
window._skLetterhead = function(meta, docTitle, refLine) {
  var css =
    '*{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
    'body{font-family:Arial,sans-serif;color:#333;font-size:13px;line-height:1.65}'+
    '@page{size:A4;margin:15mm}'+
    '.page-wrap{border:2px solid #141b4d;margin:8px;padding:0}'+
    '.sk-ref{font-size:11.5px;color:#666;padding:6px 40px 0;text-align:right}'+
    '.sk-body{padding:20px 40px 50px}'+
    'table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px}'+
    'th,td{border:1px solid #ddd;padding:8px 12px;text-align:left}'+
    'th{background:#f8fafc;font-weight:700;color:#475569}'+
    '.net-row{background:#141b4d;color:#fff;font-size:15px;font-weight:900;text-align:right;padding:12px 16px}'+
    '.signature{margin-top:50px}'+
    '.footer-note{font-size:10px;color:#aaa;border-top:1px solid #eee;padding-top:8px;margin-top:24px}'+
    '@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}';

  var header = schoolPrintHeaderHtml(docTitle || '') +
    (refLine ? '<div class="sk-ref">'+refLine+'</div>' : '');

  return { css: css, header: header };
};

// Stamp + signature block for HR letters (mirrors management.js buildDocSignatureArea)
function _skStampSig(meta, rightLabel) {
  var stampImg = localStorage.getItem('superkids_school_stamp') || '';
  var signImg  = localStorage.getItem('superkids_principal_sign') || '';
  var stampSize  = parseInt(meta.stampSize  || 90, 10);
  var signWidth  = parseInt(meta.signWidth  || 150, 10);
  var signHeight = parseInt(meta.signHeight || 60, 10);

  var stampBlock = stampImg
    ? '<img src="'+stampImg+'" style="width:'+stampSize+'px;height:'+stampSize+'px;object-fit:contain;display:block;-webkit-print-color-adjust:exact;print-color-adjust:exact"/>'
    : '<div style="width:'+stampSize+'px;height:'+stampSize+'px;border-radius:50%;border:2px dashed #ccc;display:inline-block;font-size:9px;color:#aaa;text-align:center;line-height:'+stampSize+'px">SEAL</div>';
  var signBlock = signImg
    ? '<img src="'+signImg+'" style="display:block;width:'+signWidth+'px;height:'+signHeight+'px;object-fit:contain;margin:0 auto 4px;-webkit-print-color-adjust:exact;print-color-adjust:exact"/>'
    : '<div style="height:'+signHeight+'px"></div>';
  var td = 'border:none';
  var divider = '<td width="40" style="'+td+'"></td>';

  return '<table width="100%" cellpadding="0" cellspacing="0" style="margin-top:32px;border-collapse:collapse;border:none">'+
    '<tr>'+
      '<td style="'+td+';vertical-align:bottom;text-align:left">'+stampBlock+'</td>'+
      divider+
      '<td width="30%" style="'+td+';vertical-align:bottom;text-align:center">'+
        signBlock+
        '<div style="border-bottom:1.5px solid #0F1E3D;margin-bottom:6px"></div>'+
        '<div style="font-size:11px;font-weight:700;color:#0F2050">'+rightLabel+'</div>'+
        '<div style="font-size:11px;color:#555">Owner &amp; Principal</div>'+
      '</td>'+
    '</tr>'+
  '</table>';
}

window.generateHRLetter = function(teacherId, letterType) {
  var data = DB.get();
  var t = (data.users||[]).find(function(u){return u.id===teacherId;}) || {};
  var meta = DB.getMeta();
  var principal = (data.users||[]).find(function(u){return u.role==='superadmin';}) || {};
  var sName = meta.schoolName || 'SuperKids India Preschool';
  var sAddr = (meta.schoolAddress || 'Bhosari, Pune – 411026').replace(/\n/g,'<br>');
  var todayStr = new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'});
  var _offerExpiry = (function(){ var d = new Date(); d.setDate(d.getDate()+15); return d.toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'}); })();
  var salary = parseFloat(t.baseSalary||0).toLocaleString('en-IN');
  var structs = DB.getSalaryStructures(teacherId);
  var struct = structs[0] || {};

  // Save letter record — remove any existing record of the same type first to prevent duplicates
  var _existingLetters = DB.getHRLetters(teacherId).filter(function(l){ return l.type === letterType; });
  _existingLetters.forEach(function(l){ if (DB.deleteHRLetter) DB.deleteHRLetter(l.id); });
  DB.addHRLetter({
    id: 'ltr_'+Date.now()+'_'+Math.random().toString(36).slice(2,5),
    teacherId: teacherId,
    type: letterType,
    createdBy: Session.current() ? Session.current().id : '',
    createdAt: new Date().toISOString()
  });

  var desig   = _escH(t.designation || 'Class Teacher');
  var tName   = _escH(t.name || '');
  var gender  = (t.gender||'').toLowerCase() === 'female' ? 'Ms.' : 'Mr.';
  var joinDateFmt = t.joiningDate ? new Date(t.joiningDate).toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'}) : '___________';
  var grossSal = struct.grossSalary ? '₹'+parseFloat(struct.grossSalary).toLocaleString('en-IN') : (t.baseSalary ? '₹'+parseFloat(t.baseSalary).toLocaleString('en-IN') : '₹____________');
  var principalName = _escH(meta.principalName || principal.name || 'Nivrutti Pawar');
  var sAddrPlain = (meta.schoolAddress || '').replace(/\n/g,', ');

  var li = function(txt){ return '<li style="margin-bottom:4px">'+txt+'</li>'; };
  var h3 = function(n,txt){ return '<h3 style="font-size:13px;font-weight:800;color:#0D1B4A;margin:18px 0 6px">'+n+'. '+txt+'</h3>'; };
  var p  = function(txt){ return '<p style="margin:6px 0;text-align:justify">'+txt+'</p>'; };

  var bodyHTML = '';
  if (letterType === 'Offer Letter') {
    bodyHTML =
      p('Dear '+gender+' <strong>'+tName+'</strong>,')+
      p('We are pleased to offer you the position of <strong>'+desig+'</strong> at <strong>'+_escH(sName)+'</strong>. Based on your qualifications, experience, and interactions during the selection process, we believe you will be a valuable addition to our team.')+
      p('At '+_escH(sName)+', we are committed to providing a safe, nurturing, and engaging learning environment where every child can learn, grow, and thrive. We are delighted to invite you to join us in our mission of shaping young minds and building a strong educational foundation for our students.')+
      p('The key terms of this employment offer are as follows:')+

      '<h3 style="font-size:13px;font-weight:800;color:#0D1B4A;margin:18px 0 6px">Employment Details</h3>'+
      '<table style="width:100%;border-collapse:collapse;margin:0 0 12px;font-size:13px"><tbody>'+
        [
          ['Designation', desig],
          ['Department', _escH(t.department||'Academics / Administration')],
          ['Reporting To', 'Owner &amp; Principal'],
          ['Proposed Date of Joining', joinDateFmt],
          ['Place of Posting', _escH(sName)+(sAddrPlain?', '+_escH(sAddrPlain):'')],
          ['Employment Type', _escH(t.employmentType||'Full-Time')]
        ].map(function(r){
          return '<tr><td style="padding:6px 12px;border:1px solid #ddd;width:42%;background:#f9f9f9;font-weight:600">'+r[0]+'</td><td style="padding:6px 12px;border:1px solid #ddd">'+r[1]+'</td></tr>';
        }).join('')+
      '</tbody></table>'+

      '<h3 style="font-size:13px;font-weight:800;color:#0D1B4A;margin:18px 0 6px">Compensation</h3>'+
      '<ul style="margin:0 0 10px 20px;padding:0">'+
        li('Gross Monthly Salary: <strong>'+grossSal+'</strong>')+
        li('Salary will be paid monthly after applicable statutory deductions.')+
        li('Detailed salary breakup will be provided during the joining process.')+
      '</ul>'+

      h3('','Probation')+
      p('Your employment will initially be on probation for <strong>six (6) months</strong>. During this period, your performance and suitability for the role will be evaluated. Upon successful completion of probation, your employment may be confirmed in writing.')+

      h3('','Working Hours')+
      '<ul style="margin:0 0 10px 20px;padding:0">'+
        li('Working Days: <strong>Monday to Saturday</strong>')+
        li('Working Hours: <strong>8:45 AM to 3:15 PM</strong>')+
        li('Weekly holidays and public holidays shall be as per the school calendar.')+
      '</ul>'+

      h3('','Documents Required at Joining')+
      p('Please submit self-attested copies of the following documents at the time of joining:')+
      '<ul style="margin:0 0 10px 20px;padding:0">'+
        li('Aadhaar Card')+li('PAN Card')+li('Educational Qualification Certificates')+
        li('Experience Certificates (if applicable)')+li('Address Proof')+
        li('Passport-size Photographs')+li('Bank Account Details')+
      '</ul>'+

      h3('','Acceptance of Offer')+
      p('This offer is valid until <strong>'+_offerExpiry+'</strong>. Kindly confirm your acceptance by signing and returning a copy of this letter on or before the above date.')+
      p('Upon acceptance of this offer and successful completion of all pre-employment formalities, you will receive your formal Appointment Letter on your date of joining.')+
      p('Please note that this offer is subject to:')+
      '<ul style="margin:0 0 10px 20px;padding:0">'+
        li('Verification of the information and documents provided by you.')+
        li('Submission of all required documents.')+
        li('Satisfactory background verification, where applicable.')+
        li('Compliance with the policies and code of conduct of '+_escH(sName)+'.')+
      '</ul>'+

      p('We are excited about the possibility of you joining our team and contributing to the success of our preschool. We believe your dedication, professionalism, and passion for education will make a meaningful difference in the lives of our students.')+
      p('We warmly welcome you to the '+_escH(sName)+' family and look forward to working with you.')+
      '<p style="margin:18px 0 2px"><strong>With best wishes,</strong></p>'+
      '<p style="margin:0 0 2px">For <strong>'+_escH(sName)+'</strong></p>'+
      _skStampSig(meta, principalName)+

      '<div style="border:1px solid #ccc;border-radius:6px;padding:16px;margin-top:16px;page-break-before:always;-webkit-column-break-before:always;break-before:page">'+
        '<div style="font-size:13px;font-weight:800;color:#0D1B4A;margin-bottom:12px;border-bottom:1px solid #e2e8f0;padding-bottom:8px">Acceptance of Offer</div>'+
        p('I, '+gender+' ______________________________________, hereby accept the offer of employment for the position of '+desig+' at '+_escH(sName)+' under the terms and conditions mentioned above.')+
        '<table style="width:100%;border-collapse:collapse;margin-top:14px;font-size:13px"><tbody>'+
          '<tr><td style="padding:10px 0;border:none;width:50%">Employee Signature: _______________________</td><td style="padding:10px 0;border:none">Date: _________________________________</td></tr>'+
          '<tr><td style="padding:6px 0;border:none">Employee Name: ___________________________</td><td style="padding:6px 0;border:none">Place: _________________________________</td></tr>'+
        '</tbody></table>'+
      '</div>';

  } else if (letterType === 'Appointment Letter') {
    bodyHTML =
      p('Dear '+gender+' <strong>'+tName+'</strong>,')+
      p('We are pleased to offer you employment with <strong>'+_escH(sName)+'</strong> as <strong>'+desig+'</strong>. We are delighted to welcome you to our team and look forward to your contribution in providing quality early childhood education and care.')+
      p('Your appointment is subject to the following terms and conditions:')+

      h3('1','Designation')+
      p('You are appointed as <strong>'+desig+'</strong>.')+

      h3('2','Date of Joining')+
      p('Your employment will commence on <strong>'+joinDateFmt+'</strong>.')+

      h3('3','Place of Posting')+
      p('Your initial place of posting will be:')+
      '<p style="margin:8px 0 8px 20px"><strong>'+_escH(sName)+'</strong><br>Address: '+(sAddrPlain?_escH(sAddrPlain):'___________________________________________')+'</p>'+
      p('The management may transfer you to another branch or work location, if required.')+

      h3('4','Working Hours')+
      '<ul style="margin:0 0 10px 20px;padding:0">'+
        li('Working Days: <strong>Monday to Saturday</strong>')+
        li('Office Hours: <strong>8:45 AM to 3:15 PM</strong>')+
        li('Weekly Off: Sunday and other holidays as declared by the school.')+
      '</ul>'+
      p('You are expected to report to work punctually and maintain regular attendance.')+

      h3('5','Salary &amp; Benefits')+
      p('Your Gross Monthly Salary will be <strong>'+grossSal+'</strong>.')+
      p('Salary will be paid on or before the 7th day of the following month after statutory deductions, if applicable.')+
      p('Any additional benefits or incentives will be governed by the policies of '+_escH(sName)+'.')+

      h3('6','Probation')+
      p('You will be on probation for <strong>six (6) months</strong> from your date of joining. During this period, your performance, conduct, attendance, and suitability for the role will be assessed.')+
      p('Upon successful completion of probation, your employment may be confirmed in writing.')+

      h3('7','Duties &amp; Responsibilities')+
      p('You shall:')+
      '<ul style="margin:0 0 10px 20px;padding:0">'+
        li('Perform your assigned duties sincerely and efficiently.')+
        li('Maintain a safe, caring, and child-friendly learning environment.')+
        li('Follow the curriculum, teaching plans, and school guidelines.')+
        li('Attend staff meetings, training sessions, parent meetings, and school events.')+
        li('Maintain confidentiality regarding students, parents, staff, and school information.')+
        li('Uphold the values and reputation of '+_escH(sName)+'.')+
      '</ul>'+

      h3('8','Code of Conduct')+
      p('You are expected to:')+
      '<ul style="margin:0 0 10px 20px;padding:0">'+
        li('Maintain professionalism, honesty, and integrity.')+
        li('Treat children, parents, colleagues, and visitors with dignity and respect.')+
        li('Follow all child safety, safeguarding, and hygiene protocols.')+
        li('Maintain appropriate dress and grooming standards.')+
        li('Refrain from any behavior that could negatively impact the preschool\'s reputation.')+
      '</ul>'+

      h3('9','Leave')+
      p('Leave entitlement shall be governed by the Leave Policy of '+_escH(sName)+'. All leave requests must be approved by the Principal or Management in advance, except in emergencies.')+

      h3('10','Confidentiality')+
      p('You shall maintain strict confidentiality regarding all information related to the preschool, including student records, parent information, financial data, teaching materials, policies, and business operations, during and after your employment.')+

      h3('11','Notice Period')+
      p('Either party may terminate this employment by giving <strong>30 days\'</strong> written notice or salary in lieu of notice, subject to applicable laws and school policy.')+
      p('The management reserves the right to terminate employment without notice in cases of gross misconduct, child safety violations, fraud, theft, breach of confidentiality, or any serious violation of school policies.')+

      h3('12','Documents Required')+
      p('Please submit self-attested copies of the following documents before or on your joining date:')+
      '<ul style="margin:0 0 10px 20px;padding:0">'+
        li('Aadhaar Card')+li('PAN Card')+li('Educational Certificates')+
        li('Experience Certificates (if applicable)')+li('Address Proof')+
        li('Passport-size Photographs')+li('Bank Account Details (Cancelled Cheque/Passbook)')+
      '</ul>'+

      h3('13','Acceptance of Appointment')+
      p('Please sign and return a copy of this letter as your acceptance of the appointment and the terms and conditions stated herein.')+

      p('We warmly welcome you to the '+_escH(sName)+' family. We are confident that your dedication, enthusiasm, and commitment will contribute to the growth and success of our students and institution.')+
      p('We wish you a rewarding and successful career with us.')+

      '<p style="margin:20px 0 2px"><strong>Yours sincerely,</strong></p>'+
      '<p style="margin:0 0 2px">For <strong>'+_escH(sName)+'</strong></p>'+
      _skStampSig(meta, principalName)+

      '<div style="margin-top:24px;border:1px solid #ccc;border-radius:6px;padding:16px">'+
        '<div style="font-size:13px;font-weight:800;color:#0D1B4A;margin-bottom:12px;border-bottom:1px solid #e2e8f0;padding-bottom:8px">Employee Acceptance</div>'+
        p('I, '+gender+' __________________________________________, accept the appointment as <strong>'+desig+'</strong> at '+_escH(sName)+' and agree to abide by all the terms and conditions mentioned in this Appointment &amp; Joining Letter.')+
        '<table style="width:100%;border-collapse:collapse;margin-top:14px;font-size:13px"><tbody>'+
          '<tr><td style="padding:10px 0;border:none;width:50%">Employee Signature: _______________________</td><td style="padding:10px 0;border:none">Date: ____________________________________</td></tr>'+
          '<tr><td style="padding:6px 0;border:none">Employee Name: ___________________________</td><td style="padding:6px 0;border:none">Place: ___________________________________</td></tr>'+
        '</tbody></table>'+
      '</div>';
  } else if (letterType === 'Probation Confirmation') {
    bodyHTML = '<p>Dear <strong>'+_escH(t.name)+'</strong>,</p>'+
      '<p>We are pleased to inform you that, following a satisfactory evaluation of your performance during the probation period, your services are hereby confirmed as <strong>'+_escH(t.designation||'Class Teacher')+'</strong> with effect from <strong>'+(t.confirmationDate?formatDate(t.confirmationDate):todayStr)+'</strong>.</p>'+
      '<p>You will continue to be governed by all existing terms and conditions of your employment. We look forward to your continued contributions to the school.</p>';
  } else if (letterType === 'Promotion Letter') {
    bodyHTML = '<p>Dear <strong>'+_escH(t.name)+'</strong>,</p>'+
      '<p>We are pleased to announce your promotion to the position of <strong>'+_escH(t.designation||'Senior Teacher')+'</strong> effective <strong>'+todayStr+'</strong>.</p>'+
      '<p>This promotion is in recognition of your excellent performance, dedication, and commitment to the school. Your revised salary structure will be shared separately.</p>'+
      '<p>Congratulations on this achievement! We look forward to your continued contributions.</p>';
  } else if (letterType === 'Increment Letter') {
    bodyHTML = '<p>Dear <strong>'+_escH(t.name)+'</strong>,</p>'+
      '<p>We are pleased to inform you that, in recognition of your performance and contribution, your salary has been revised to <strong>₹'+salary+'</strong> per month with effect from <strong>'+todayStr+'</strong>.</p>'+
      '<p>The revised salary structure will be reflected in your payslip from the next payroll cycle.</p>'+
      '<p>We appreciate your dedication and look forward to your continued growth with us.</p>';
  } else if (letterType === 'Experience Letter') {
    bodyHTML = '<p>To Whom It May Concern,</p>'+
      '<p>This is to certify that <strong>'+_escH(t.name)+'</strong> (Employee ID: '+_escH(t.employeeId||'N/A')+') was employed with <strong>'+sName+'</strong> as <strong>'+_escH(t.designation||'Class Teacher')+'</strong> in the <strong>'+_escH(t.department||'Teaching')+'</strong> department from <strong>'+formatDate(t.joiningDate)+'</strong>.</p>'+
      '<p>During their tenure, they demonstrated excellent dedication, professionalism, and teaching skills. We wish them the very best in their future endeavours.</p>';
  } else if (letterType === 'Relieving Letter') {
    bodyHTML = '<p>Dear <strong>'+_escH(t.name)+'</strong>,</p>'+
      '<p>This is to confirm that you have been relieved from the position of <strong>'+_escH(t.designation||'Class Teacher')+'</strong> at <strong>'+sName+'</strong> with effect from <strong>'+todayStr+'</strong>.</p>'+
      '<p>All pending dues, handovers, and formalities have been completed to the satisfaction of the management. We wish you success in your future career.</p>';
  }

  // Appointment Letter & Offer Letter have their own embedded signature/acceptance block
  var hasEmbeddedSig = (letterType === 'Appointment Letter' || letterType === 'Offer Letter');

  var genericSigBlock = hasEmbeddedSig ? '' :
    '<div class="signature" style="margin-top:50px">'+
      '<p style="font-size:13px">Yours sincerely,</p>'+
      '<br><br>'+
      '<p style="font-weight:700">______________________________</p>'+
      '<p style="font-weight:700">'+_escH(principalName)+'</p>'+
      '<p style="color:#666">'+_escH(sName)+'</p>'+
    '</div>';

  var lh = _skLetterhead(meta, letterType.toUpperCase(), 'Date: '+todayStr+'&nbsp;&nbsp;|&nbsp;&nbsp;Ref: '+_escH(t.employeeId||'N/A')+'/'+new Date().getFullYear());
  var win = window.open('','_blank');
  win.document.write('<!DOCTYPE html><html><head><title>'+letterType+' — '+_escH(t.name)+'</title>'+SCHOOL_PRINT_FONTS_HTML+
    '<style>'+lh.css+
    'ul{margin:0 0 10px 20px;padding:0}li{margin-bottom:4px}p{margin:6px 0}'+
    '.ref-box{background:#f9f6f0;border-left:3px solid #D4A017;padding:10px 14px;border-radius:4px;margin-bottom:16px;font-size:12px}'+
    '</style></head><body>'+
    '<div class="page-wrap">'+
    lh.header+
    '<div class="sk-body">'+
      '<div class="ref-box">'+
        '<strong>To:</strong> '+_escH(t.name)+'&nbsp;&nbsp;|&nbsp;&nbsp;'+
        '<strong>Designation:</strong> '+_escH(t.designation||'Teacher')+'&nbsp;&nbsp;|&nbsp;&nbsp;'+
        '<strong>Emp ID:</strong> '+_escH(t.employeeId||'N/A')+
      '</div>'+
      bodyHTML+
      genericSigBlock+
      '<div class="footer-note" style="margin-top:24px">This is a computer-generated document issued by '+_escH(sName)+'. For queries contact '+_escH(meta.schoolEmail||'')+'</div>'+
    '</div>'+
    '</div>'+
    '<script>window.onload=function(){var p=function(){window.print()};if(document.fonts&&document.fonts.ready){document.fonts.ready.then(function(){setTimeout(p,250)})}else{setTimeout(p,400)}}<\/script>'+
  '</body></html>');
  win.document.close();
};

// ==================== SALARY STRUCTURE ====================
window.openTeacherSalary = function(teacherId) {
  var data = DB.get();
  var t = (data.users||[]).find(function(u){return u.id===teacherId;}) || {};
  var structs = DB.getSalaryStructures(teacherId);
  var latest = structs[0] || {};
  var today = new Date().toISOString().split('T')[0];

  function calcNet() {
    var basic = parseFloat(document.getElementById('ss-basic').value)||0;
    var hra = parseFloat(document.getElementById('ss-hra').value)||0;
    var conv = parseFloat(document.getElementById('ss-conv').value)||0;
    var special = parseFloat(document.getElementById('ss-special').value)||0;
    var bonus = parseFloat(document.getElementById('ss-bonus').value)||0;
    var pf = parseFloat(document.getElementById('ss-pf').value)||0;
    var pt = parseFloat(document.getElementById('ss-pt').value)||0;
    var tds = parseFloat(document.getElementById('ss-tds').value)||0;
    var other = parseFloat(document.getElementById('ss-otherded').value)||0;
    var gross = basic+hra+conv+special+bonus;
    var totalDed = pf+pt+tds+other;
    var net = gross - totalDed;
    var g = document.getElementById('ss-gross'); if (g) g.value = gross.toFixed(2);
    var td = document.getElementById('ss-totded'); if (td) td.value = totalDed.toFixed(2);
    var n = document.getElementById('ss-net'); if (n) { n.value = net.toFixed(2); n.style.color = net>=0?'#10b981':'#ef4444'; }
    // auto-set base salary
    var bs = document.getElementById('ss-base-hint'); if (bs) bs.textContent = 'CTC: ₹'+gross.toLocaleString('en-IN');
    // suggest PF = 12% of basic
    if (!document.getElementById('ss-pf').dataset.manualPf && basic > 0) {
      var sugPf = Math.round(basic * 0.12);
      document.getElementById('ss-pf').placeholder = 'PF ≈ ₹'+sugPf;
    }
  }

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'tch-salary-modal';
  overlay.innerHTML = '<div class="modal" style="max-width:700px;width:calc(100% - 24px);max-height:90vh;display:flex;flex-direction:column;padding:0">'+
    '<div class="modal-header" style="flex-shrink:0;padding:16px 24px">'+
      '<h3 class="modal-title"><i class="fas fa-rupee-sign" style="color:#10b981;margin-right:8px"></i>Salary Structure — '+_escH(t.name)+'</h3>'+
      '<button class="btn btn-secondary btn-sm" onclick="document.getElementById(\'tch-salary-modal\').remove()"><i class="fas fa-times"></i></button>'+
    '</div>'+
    '<div style="overflow-y:auto;padding:20px 24px;flex:1">'+

      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">'+
        // Earnings
        '<div>'+
          '<div style="font-size:13px;font-weight:800;color:#065f46;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;padding-bottom:8px;border-bottom:2px solid #d1fae5"><i class="fas fa-plus-circle" style="margin-right:6px"></i>Earnings</div>'+
          '<div class="form-group" style="margin-bottom:10px"><label class="form-label">Basic Salary (₹)</label><input id="ss-basic" class="form-control" type="number" min="0" step="0.01" value="'+(latest.basicSalary||t.baseSalary||'')+'" oninput="_ssCalc()"/></div>'+
          '<div class="form-group" style="margin-bottom:10px"><label class="form-label">HRA (₹) <span style="font-weight:400;color:#94a3b8;font-size:11px">Housing Rent Allowance</span></label><input id="ss-hra" class="form-control" type="number" min="0" step="0.01" value="'+(latest.hra||'')+'" oninput="_ssCalc()"/></div>'+
          '<div class="form-group" style="margin-bottom:10px"><label class="form-label">Conveyance (₹)</label><input id="ss-conv" class="form-control" type="number" min="0" step="0.01" value="'+(latest.conveyance||'')+'" oninput="_ssCalc()"/></div>'+
          '<div class="form-group" style="margin-bottom:10px"><label class="form-label">Special Allowance (₹)</label><input id="ss-special" class="form-control" type="number" min="0" step="0.01" value="'+(latest.specialAllowance||'')+'" oninput="_ssCalc()"/></div>'+
          '<div class="form-group" style="margin-bottom:10px"><label class="form-label">Bonus / Incentive (₹)</label><input id="ss-bonus" class="form-control" type="number" min="0" step="0.01" value="'+(latest.bonus||'')+'" oninput="_ssCalc()"/></div>'+
          '<div style="background:#f0fdf4;border-radius:8px;padding:12px;margin-top:8px"><label class="form-label" style="color:#065f46">Gross Salary (₹)</label><input id="ss-gross" class="form-control" type="text" readonly style="background:#ecfdf5;font-weight:800;color:#065f46" value="'+(latest.grossSalary||'0.00')+'"/><div id="ss-base-hint" style="font-size:11px;color:#94a3b8;margin-top:4px"></div></div>'+
        '</div>'+
        // Deductions
        '<div>'+
          '<div style="font-size:13px;font-weight:800;color:#991b1b;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;padding-bottom:8px;border-bottom:2px solid #fee2e2"><i class="fas fa-minus-circle" style="margin-right:6px"></i>Deductions</div>'+
          '<div class="form-group" style="margin-bottom:10px"><label class="form-label">PF (₹) <span style="font-weight:400;color:#94a3b8;font-size:11px">12% of Basic</span></label><input id="ss-pf" class="form-control" type="number" min="0" step="0.01" value="'+(latest.pfDeduction||'')+'" oninput="this.dataset.manualPf=\'1\';_ssCalc()"/></div>'+
          '<div class="form-group" style="margin-bottom:10px"><label class="form-label">Professional Tax (₹)</label><input id="ss-pt" class="form-control" type="number" min="0" step="0.01" value="'+(latest.professionalTax||200)+'" oninput="_ssCalc()"/></div>'+
          '<div class="form-group" style="margin-bottom:10px"><label class="form-label">TDS (₹)</label><input id="ss-tds" class="form-control" type="number" min="0" step="0.01" value="'+(latest.tds||0)+'" oninput="_ssCalc()"/></div>'+
          '<div class="form-group" style="margin-bottom:10px"><label class="form-label">Other Deductions (₹) <span style="font-weight:400;color:#94a3b8;font-size:11px">Leave / Loan / Advance</span></label><input id="ss-otherded" class="form-control" type="number" min="0" step="0.01" value="'+(latest.otherDeductions||0)+'" oninput="_ssCalc()"/></div>'+
          '<div style="background:#fff5f5;border-radius:8px;padding:12px;margin-top:8px"><label class="form-label" style="color:#991b1b">Total Deductions (₹)</label><input id="ss-totded" class="form-control" type="text" readonly style="background:#fee2e2;font-weight:700;color:#ef4444" value="'+(latest.totalDeductions||'0.00')+'"/></div>'+
          '<div style="background:#f0fdf4;border-radius:8px;padding:12px;margin-top:8px"><label class="form-label" style="color:#10b981">Net Pay (₹)</label><input id="ss-net" class="form-control" type="text" readonly style="background:#ecfdf5;font-weight:900;font-size:16px;color:#10b981" value="'+(latest.netSalary||'0.00')+'"/></div>'+
        '</div>'+
      '</div>'+

      '<div style="margin-top:16px"><label class="form-label">Effective From *</label><input id="ss-effdate" class="form-control" type="date" value="'+(latest.effectiveFrom||today)+'" style="max-width:200px"/></div>'+

      (structs.length > 0
        ? '<div style="margin-top:20px"><h4 style="font-size:13px;font-weight:800;color:#0F2050;margin:0 0 10px"><i class="fas fa-history" style="margin-right:6px"></i>Revision History</h4>'+
            '<table style="width:100%;border-collapse:collapse;font-size:12px">'+
              '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
                '<th style="text-align:left;padding:8px 10px;color:#64748b;font-weight:700">Effective From</th>'+
                '<th style="text-align:right;padding:8px 10px;color:#64748b;font-weight:700">Gross</th>'+
                '<th style="text-align:right;padding:8px 10px;color:#64748b;font-weight:700">Net Pay</th>'+
                '<th style="text-align:center;padding:8px 10px;color:#64748b;font-weight:700">Action</th>'+
              '</tr></thead>'+
              '<tbody>'+structs.map(function(s){
                return '<tr style="border-bottom:1px solid #f1f5f9">'+
                  '<td style="padding:8px 10px;color:#475569">'+formatDate(s.effectiveFrom)+'</td>'+
                  '<td style="padding:8px 10px;text-align:right;color:#374151">₹'+parseFloat(s.grossSalary||0).toLocaleString('en-IN')+'</td>'+
                  '<td style="padding:8px 10px;text-align:right;font-weight:700;color:#10b981">₹'+parseFloat(s.netSalary||0).toLocaleString('en-IN')+'</td>'+
                  '<td style="padding:8px 10px;text-align:center"><button class="btn btn-danger btn-sm" onclick="_delSalStruct(\''+s.id+'\',\''+teacherId+'\')"><i class="fas fa-trash"></i></button></td>'+
                '</tr>';
              }).join('')+
              '</tbody></table></div>'
        : '')+

    '</div>'+
    '<div style="padding:14px 24px;border-top:1px solid #e2e8f0;display:flex;justify-content:flex-end;gap:10px;flex-shrink:0">'+
      '<button class="btn btn-secondary" onclick="document.getElementById(\'tch-salary-modal\').remove()">Cancel</button>'+
      '<button class="btn btn-primary" onclick="_saveSalaryStructure(\''+teacherId+'\')"><i class="fas fa-save"></i> Save Structure</button>'+
    '</div>'+
  '</div>';

  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
  // Init calc after DOM ready
  setTimeout(function() { if (typeof _ssCalc === 'function') _ssCalc(); }, 50);
};

window._ssCalc = function() {
  var basic = parseFloat(document.getElementById('ss-basic').value)||0;
  var hra = parseFloat(document.getElementById('ss-hra').value)||0;
  var conv = parseFloat(document.getElementById('ss-conv').value)||0;
  var special = parseFloat(document.getElementById('ss-special').value)||0;
  var bonus = parseFloat(document.getElementById('ss-bonus').value)||0;
  var pf = parseFloat(document.getElementById('ss-pf').value)||0;
  var pt = parseFloat(document.getElementById('ss-pt').value)||0;
  var tds = parseFloat(document.getElementById('ss-tds').value)||0;
  var other = parseFloat(document.getElementById('ss-otherded').value)||0;
  var gross = basic+hra+conv+special+bonus;
  var totalDed = pf+pt+tds+other;
  var net = gross - totalDed;
  var g = document.getElementById('ss-gross'); if (g) g.value = gross.toFixed(2);
  var td = document.getElementById('ss-totded'); if (td) td.value = totalDed.toFixed(2);
  var n = document.getElementById('ss-net'); if (n) { n.value = net.toFixed(2); n.style.color = net>=0?'#10b981':'#ef4444'; }
};

window._saveSalaryStructure = function(teacherId) {
  var basic = parseFloat(document.getElementById('ss-basic').value)||0;
  var hra = parseFloat(document.getElementById('ss-hra').value)||0;
  var conv = parseFloat(document.getElementById('ss-conv').value)||0;
  var special = parseFloat(document.getElementById('ss-special').value)||0;
  var bonus = parseFloat(document.getElementById('ss-bonus').value)||0;
  var pf = parseFloat(document.getElementById('ss-pf').value)||0;
  var pt = parseFloat(document.getElementById('ss-pt').value)||0;
  var tds = parseFloat(document.getElementById('ss-tds').value)||0;
  var other = parseFloat(document.getElementById('ss-otherded').value)||0;
  var effDate = document.getElementById('ss-effdate').value;
  if (!effDate) { showToast('Effective date is required', 'error'); return; }
  if (basic <= 0) { showToast('Basic salary is required', 'error'); return; }
  var gross = basic+hra+conv+special+bonus;
  var totalDed = pf+pt+tds+other;
  var net = gross - totalDed;

  DB.addSalaryStructure({
    id: 'ss_'+Date.now()+'_'+Math.random().toString(36).slice(2,5),
    teacherId: teacherId,
    effectiveFrom: effDate,
    basicSalary: basic, hra: hra, conveyance: conv, specialAllowance: special, bonus: bonus,
    grossSalary: gross,
    pfDeduction: pf, professionalTax: pt, tds: tds, otherDeductions: other,
    totalDeductions: totalDed, netSalary: net,
    createdBy: Session.current() ? Session.current().id : '',
    createdAt: new Date().toISOString()
  });
  // Also update user's baseSalary
  DB.updateUser(teacherId, { baseSalary: net });
  document.getElementById('tch-salary-modal').remove();
  showToast('Salary structure saved!', 'success');
  renderTeachers();
};

window._delSalStruct = function(id, teacherId) {
  confirmDialog('Delete this salary revision?', function() {
    DB.deleteSalaryStructure(id);
    document.getElementById('tch-salary-modal').remove();
    openTeacherSalary(teacherId);
  });
};

window._deleteSalaryPaymentAdmin = function(id, teacherId) {
  var user = Session.current();
  if (!user || user.role !== 'superadmin') { showToast('Only a Super Admin can delete payment history.', 'error'); return; }
  var p = DB.getSalaryPayments(teacherId).find(function(x) { return x.id === id; });
  var mLabel = p ? _fmtMonth(p.month) : '';
  confirmDialog('Delete this salary payment record' + (mLabel ? ' (' + mLabel + ')' : '') + '? This cannot be undone.', function() {
    DB.deleteSalaryPayment(id);
    showToast('Payment record deleted', 'success');
    document.getElementById('tch-detail-modal').remove();
    openTeacherDetail(teacherId);
  });
};

// ==================== LEAVE MANAGEMENT (ADMIN) ====================
window.openTeacherLeaveAdmin = function(teacherId) {
  var data = DB.get();
  var teacher = (data.users || []).find(function(u) { return u.id === teacherId; });
  if (!teacher) return;
  var year = new Date().getFullYear().toString();
  var leaves = DB.getStaffLeaves(teacherId);
  var balance = DB.getLeaveBalance(teacherId, year);

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'tch-leave-admin-modal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px';

  var balCards = balance.map(function(b) {
    var pct = Math.max(0, Math.round((b.remaining / b.total) * 100));
    var col = pct > 50 ? '#10b981' : pct > 25 ? '#f59e0b' : '#ef4444';
    return '<div style="background:#f8fafc;border-radius:10px;padding:14px 16px;flex:1;min-width:120px">'+
      '<div style="font-size:11px;font-weight:700;color:#64748b;margin-bottom:4px">'+_escH(b.type)+'</div>'+
      '<div style="font-size:22px;font-weight:900;color:'+col+'">'+b.remaining+'<span style="font-size:11px;color:#94a3b8;font-weight:500">/'+b.total+'</span></div>'+
      '<div style="font-size:10px;color:#94a3b8;margin-top:2px">'+b.used+' used</div>'+
      '<div style="margin-top:8px;background:#e2e8f0;border-radius:4px;height:5px"><div style="background:'+col+';width:'+pct+'%;height:5px;border-radius:4px"></div></div>'+
    '</div>';
  }).join('');

  var leaveRows = leaves.length > 0
    ? leaves.map(function(l) {
        var sc = l.status === 'Approved' ? '#10b981' : l.status === 'Rejected' ? '#ef4444' : '#f59e0b';
        return '<tr style="border-bottom:1px solid #f1f5f9">'+
          '<td style="padding:10px 12px;color:#374151">'+formatDate(l.fromDate)+(l.toDate && l.toDate !== l.fromDate ? ' to '+formatDate(l.toDate) : '')+'</td>'+
          '<td style="padding:10px 12px;color:#475569">'+_escH(l.leaveType)+'</td>'+
          '<td style="padding:10px 12px;text-align:center;font-weight:700;color:#374151">'+(l.days||1)+'</td>'+
          '<td style="padding:10px 12px;color:#64748b;font-size:12px">'+_escH(l.reason||'-')+'</td>'+
          '<td style="padding:10px 12px;text-align:center"><span style="background:'+sc+'22;color:'+sc+';padding:2px 10px;border-radius:6px;font-size:11px;font-weight:700">'+l.status+'</span></td>'+
          (l.status === 'Pending' ?
            '<td style="padding:10px 12px;text-align:center">'+
              '<div style="display:flex;gap:6px;justify-content:center">'+
              '<button class="btn btn-success btn-sm" onclick="adminReviewTeacherLeave(\''+l.id+'\',\'Approved\',\''+teacherId+'\')"><i class="fas fa-check"></i></button>'+
              '<button class="btn btn-danger btn-sm" onclick="adminReviewTeacherLeave(\''+l.id+'\',\'Rejected\',\''+teacherId+'\')"><i class="fas fa-times"></i></button>'+
              '</div>'+
            '</td>' :
            '<td style="padding:10px 12px;text-align:center;font-size:11px;color:#94a3b8">'+(l.remarks||'-')+'</td>'
          )+
        '</tr>';
      }).join('')
    : '<tr><td colspan="6" style="text-align:center;padding:24px;color:#94a3b8">No leave records</td></tr>';

  overlay.innerHTML =
    '<div style="background:#fff;border-radius:16px;width:100%;max-width:820px;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,0.2)">'+
      '<div style="padding:18px 24px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;flex-shrink:0">'+
        '<div>'+
          '<h3 style="margin:0;font-size:16px;font-weight:800;color:#0F2050">Leave Record — '+_escH(teacher.name)+'</h3>'+
          '<div style="font-size:12px;color:#64748b;margin-top:2px">'+year+' Leave Balance</div>'+
        '</div>'+
        '<button onclick="document.getElementById(\'tch-leave-admin-modal\').remove()" style="background:none;border:none;font-size:20px;color:#94a3b8;cursor:pointer">&times;</button>'+
      '</div>'+
      '<div style="padding:20px 24px;flex:1;overflow-y:auto">'+
        '<div style="display:flex;gap:12px;margin-bottom:20px;flex-wrap:wrap">'+balCards+'</div>'+
        '<div style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden">'+
          '<table style="width:100%;border-collapse:collapse;font-size:13px">'+
            '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
              '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Date(s)</th>'+
              '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Type</th>'+
              '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Days</th>'+
              '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Reason</th>'+
              '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Status</th>'+
              '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Action</th>'+
            '</tr></thead>'+
            '<tbody>'+leaveRows+'</tbody>'+
          '</table>'+
        '</div>'+
      '</div>'+
      '<div style="padding:14px 24px;border-top:1px solid #e2e8f0;display:flex;justify-content:flex-end;flex-shrink:0">'+
        '<button class="btn btn-secondary" onclick="document.getElementById(\'tch-leave-admin-modal\').remove()">Close</button>'+
      '</div>'+
    '</div>';

  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
};

window.adminReviewTeacherLeave = function(lid, status, teacherId) {
  DB.updateStaffLeave(lid, { status: status, approvedBy: Session.current().id, approvedAt: new Date().toISOString() });
  showToast('Leave ' + status.toLowerCase() + '!', status === 'Approved' ? 'success' : 'warning');
  document.getElementById('tch-leave-admin-modal').remove();
  openTeacherLeaveAdmin(teacherId);
};

// ==================== LEAVE TYPE CONFIG ====================
window.openLeaveTypeConfig = function() {
  var config = DB.getLeaveTypeConfig();
  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'leave-config-modal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px';

  function renderRows(cfg) {
    return cfg.map(function(lt, i) {
      return '<tr style="border-bottom:1px solid #f1f5f9">'+
        '<td style="padding:10px 12px"><input class="form-control" value="'+_escH(lt.name)+'" onchange="window._ltcData['+i+'].name=this.value" style="min-width:140px"/></td>'+
        '<td style="padding:10px 12px;text-align:center"><input class="form-control" value="'+_escH(lt.code)+'" onchange="window._ltcData['+i+'].code=this.value" style="max-width:70px;text-align:center"/></td>'+
        '<td style="padding:10px 12px;text-align:center"><input class="form-control" type="number" min="0" max="365" value="'+lt.totalDays+'" onchange="window._ltcData['+i+'].totalDays=+this.value" style="max-width:80px;text-align:center"/></td>'+
        '<td style="padding:10px 12px;text-align:center"><input type="checkbox" '+(lt.paid?'checked':'')+' onchange="window._ltcData['+i+'].paid=this.checked" style="transform:scale(1.3)"/></td>'+
        '<td style="padding:10px 12px;text-align:center"><input type="checkbox" '+(lt.carryForward?'checked':'')+' onchange="window._ltcData['+i+'].carryForward=this.checked" style="transform:scale(1.3)"/></td>'+
        '<td style="padding:10px 12px;text-align:center"><input type="checkbox" '+(lt.active?'checked':'')+' onchange="window._ltcData['+i+'].active=this.checked" style="transform:scale(1.3)"/></td>'+
        '<td style="padding:10px 12px;text-align:center"><button class="btn btn-danger btn-sm" onclick="window._ltcDelete('+i+')"><i class="fas fa-trash"></i></button></td>'+
      '</tr>';
    }).join('');
  }

  window._ltcData = JSON.parse(JSON.stringify(config));
  window._ltcDelete = function(i) {
    window._ltcData.splice(i, 1);
    var tbody = document.getElementById('ltc-tbody');
    if (tbody) tbody.innerHTML = renderRows(window._ltcData);
  };
  window._ltcAdd = function() {
    window._ltcData.push({ id: 'ltc_'+Date.now(), name: 'New Leave Type', code: 'NL', totalDays: 10, carryForward: false, paid: true, active: true });
    var tbody = document.getElementById('ltc-tbody');
    if (tbody) tbody.innerHTML = renderRows(window._ltcData);
  };

  overlay.innerHTML =
    '<div style="background:#fff;border-radius:16px;width:100%;max-width:760px;max-height:85vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,0.2)">'+
      '<div style="padding:18px 24px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;flex-shrink:0">'+
        '<h3 style="margin:0;font-size:16px;font-weight:800;color:#0F2050"><i class="fas fa-sliders-h" style="margin-right:8px;color:#6366f1"></i>Configure Leave Types</h3>'+
        '<button onclick="document.getElementById(\'leave-config-modal\').remove()" style="background:none;border:none;font-size:20px;color:#94a3b8;cursor:pointer">&times;</button>'+
      '</div>'+
      '<div style="padding:20px 24px;flex:1;overflow-y:auto">'+
        '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px 16px;margin-bottom:16px;font-size:13px;color:#1e40af">'+
          '<i class="fas fa-info-circle" style="margin-right:6px"></i>These settings apply to all teachers. Changes take effect immediately.'+
        '</div>'+
        '<div style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden">'+
          '<table style="width:100%;border-collapse:collapse;font-size:13px">'+
            '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
              '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Leave Type</th>'+
              '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Code</th>'+
              '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Days/Year</th>'+
              '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Paid</th>'+
              '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Carry Fwd</th>'+
              '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Active</th>'+
              '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Del</th>'+
            '</tr></thead>'+
            '<tbody id="ltc-tbody">'+renderRows(window._ltcData)+'</tbody>'+
          '</table>'+
        '</div>'+
        '<button class="btn btn-secondary" onclick="window._ltcAdd()" style="margin-top:12px"><i class="fas fa-plus"></i> Add Leave Type</button>'+
      '</div>'+
      '<div style="padding:14px 24px;border-top:1px solid #e2e8f0;display:flex;justify-content:flex-end;gap:10px;flex-shrink:0">'+
        '<button class="btn btn-secondary" onclick="document.getElementById(\'leave-config-modal\').remove()">Cancel</button>'+
        '<button class="btn btn-primary" onclick="_saveLeaveTypeConfig()"><i class="fas fa-save"></i> Save Configuration</button>'+
      '</div>'+
    '</div>';

  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
};

window._saveLeaveTypeConfig = function() {
  DB.saveLeaveTypeConfig(window._ltcData);
  document.getElementById('leave-config-modal').remove();
  showToast('Leave type configuration saved!', 'success');
  renderTeachers();
};

// ==================== ATTENDANCE REPORT ====================
// Pull authoritative GPS-verified records from the server (D1) and merge
// into the local staffAttendance list so reports show location data even
// when the local mirror is missing it. In-memory only — no server write.
window._mergeServerAtt = function(month) {
  var token = localStorage.getItem('sk_session_token');
  if (!token) return Promise.resolve(false);
  var sess = typeof Session !== 'undefined' ? Session.current() : null;
  var url = (sess && sess.role === 'superadmin')
    ? '/api/staff-attendance/all?month=' + encodeURIComponent(month || '')
    : '/api/staff-attendance?month=' + encodeURIComponent(month || '');
  return fetch(url, { headers: { 'Authorization': 'Bearer ' + token } })
    .then(function(r) { return r.json(); })
    .then(function(json) {
      var items = (json && json.items) || [];
      if (!items.length) return false;
      var data = DB.get();
      if (!data.staffAttendance) data.staffAttendance = [];
      var changed = false;
      items.forEach(function(s) {
        var local = data.staffAttendance.find(function(r) { return r.teacherId === s.user_id && r.date === s.date; });
        if (local) {
          if (s.check_in_lat != null && local.checkInLat == null) {
            local.checkInLat = s.check_in_lat; local.checkInLng = s.check_in_lng;
            local.distanceMeters = s.distance_meters; changed = true;
          }
          if (s.check_out && !local.checkOut) { local.checkOut = s.check_out; changed = true; }
          if (!local.checkIn && s.check_in) { local.checkIn = s.check_in; changed = true; }
        } else {
          data.staffAttendance.push({
            id: s.id, teacherId: s.user_id, date: s.date, status: s.status || 'Present',
            checkIn: s.check_in, checkOut: s.check_out, lateArrival: !!s.late_arrival,
            note: s.note || '', checkInLat: s.check_in_lat, checkInLng: s.check_in_lng,
            distanceMeters: s.distance_meters, createdAt: s.created_at
          });
          changed = true;
        }
      });
      return changed;
    })
    .catch(function() { return false; });
};

function _attLocText(r) {
  var lat = r.checkInLat || r.check_in_lat;
  var lng = r.checkInLng || r.check_in_lng;
  var dist = r.distanceMeters != null ? r.distanceMeters : (r.distance_meters != null ? r.distance_meters : null);
  if (!lat || !lng) return null;
  return {
    lat: lat, lng: lng, dist: dist,
    coords: Number(lat).toFixed(6) + ', ' + Number(lng).toFixed(6),
    label: dist != null ? Math.round(dist) + 'm from school' : 'GPS verified',
    mapsUrl: 'https://maps.google.com/?q=' + lat + ',' + lng
  };
}

window.openAttendanceReport = function(teacherId) {
  var data = DB.get();
  var teachers = teacherId
    ? [(data.users || []).find(function(u) { return u.id === teacherId; })].filter(Boolean)
    : (data.users || []).filter(function(u) { return u.role === 'subadmin' && !u.deleted; });

  var now = new Date();
  var defMonth = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  window._attRptMonth = window._attRptMonth || defMonth;

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'att-report-modal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px';

  function buildReport() {
    var month = window._attRptMonth;
    var rows = teachers.map(function(t) {
      var recs = DB.getStaffAttendance(t.id).filter(function(r) { return r.date && r.date.startsWith(month); });
      var present = recs.filter(function(r) { return r.status === 'Present'; }).length;
      var absent = recs.filter(function(r) { return r.status === 'Absent'; }).length;
      var halfDay = recs.filter(function(r) { return r.status === 'Half-Day'; }).length;
      var late = recs.filter(function(r) { return r.lateArrival; }).length;
      var total = recs.length;
      var pct = total ? Math.round((present + halfDay * 0.5) / total * 100) : 0;
      var col = pct >= 85 ? '#10b981' : pct >= 70 ? '#f59e0b' : '#ef4444';
      var cls = (data.classes||[]).find(function(c) { return c.teacherId === t.id; });
      return '<tr style="border-bottom:1px solid #f1f5f9">'+
        '<td style="padding:10px 12px">'+
          '<div style="font-weight:700;color:#374151;font-size:13px">'+_escH(t.name)+'</div>'+
          '<div style="font-size:11px;color:#94a3b8">'+(cls ? _escH(cls.name) : _escH(t.designation||'Teacher'))+'</div>'+
        '</td>'+
        '<td style="padding:10px 12px;text-align:center;color:#10b981;font-weight:700">'+present+'</td>'+
        '<td style="padding:10px 12px;text-align:center;color:#ef4444;font-weight:700">'+absent+'</td>'+
        '<td style="padding:10px 12px;text-align:center;color:#f59e0b;font-weight:700">'+halfDay+'</td>'+
        '<td style="padding:10px 12px;text-align:center;color:#f97316;font-weight:700">'+late+'</td>'+
        '<td style="padding:10px 12px;text-align:center">'+
          '<span style="background:'+col+'22;color:'+col+';padding:2px 10px;border-radius:6px;font-size:12px;font-weight:700">'+pct+'%</span>'+
        '</td>'+
        '<td style="padding:10px 12px;text-align:center">'+
          '<button class="btn btn-sm" style="background:#eff6ff;color:#2563eb;border:none" onclick="openTeacherAttLog(\''+t.id+'\',\''+month+'\')"><i class="fas fa-eye"></i></button>'+
        '</td>'+
      '</tr>';
    }).join('');

    var allRecs = [];
    teachers.forEach(function(t) {
      DB.getStaffAttendance(t.id).filter(function(r) { return r.date && r.date.startsWith(month); }).forEach(function(r) { allRecs.push(r); });
    });
    var totPresent = allRecs.filter(function(r) { return r.status === 'Present'; }).length;
    var totLate = allRecs.filter(function(r) { return r.lateArrival; }).length;
    var avgPct = allRecs.length ? Math.round((totPresent / allRecs.length) * 100) : 0;

    return '<div style="display:flex;gap:12px;margin-bottom:16px;flex-wrap:wrap">'+
        '<div style="background:#d1fae5;border-radius:10px;padding:14px 20px;flex:1;min-width:100px;text-align:center">'+
          '<div style="font-size:22px;font-weight:900;color:#065f46">'+teachers.length+'</div>'+
          '<div style="font-size:11px;color:#065f46;font-weight:700;margin-top:2px">Total Staff</div>'+
        '</div>'+
        '<div style="background:#dbeafe;border-radius:10px;padding:14px 20px;flex:1;min-width:100px;text-align:center">'+
          '<div style="font-size:22px;font-weight:900;color:#1e40af">'+avgPct+'%</div>'+
          '<div style="font-size:11px;color:#1e40af;font-weight:700;margin-top:2px">Avg Attendance</div>'+
        '</div>'+
        '<div style="background:#fef3c7;border-radius:10px;padding:14px 20px;flex:1;min-width:100px;text-align:center">'+
          '<div style="font-size:22px;font-weight:900;color:#92400e">'+totLate+'</div>'+
          '<div style="font-size:11px;color:#92400e;font-weight:700;margin-top:2px">Late Arrivals</div>'+
        '</div>'+
      '</div>'+
      '<div style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden">'+
        '<table style="width:100%;border-collapse:collapse;font-size:13px">'+
          '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
            '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Teacher</th>'+
            '<th style="text-align:center;padding:10px 12px;color:#10b981;font-weight:700">Present</th>'+
            '<th style="text-align:center;padding:10px 12px;color:#ef4444;font-weight:700">Absent</th>'+
            '<th style="text-align:center;padding:10px 12px;color:#f59e0b;font-weight:700">Half-Day</th>'+
            '<th style="text-align:center;padding:10px 12px;color:#f97316;font-weight:700">Late</th>'+
            '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Attendance%</th>'+
            '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Details</th>'+
          '</tr></thead>'+
          '<tbody>'+(rows || '<tr><td colspan="7" style="text-align:center;padding:24px;color:#94a3b8">No data for this month</td></tr>')+'</tbody>'+
        '</table>'+
      '</div>';
  }

  overlay.innerHTML =
    '<div style="background:#fff;border-radius:16px;width:100%;max-width:900px;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,0.2)">'+
      '<div style="padding:18px 24px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;flex-shrink:0">'+
        '<h3 style="margin:0;font-size:16px;font-weight:800;color:#0F2050"><i class="fas fa-chart-bar" style="margin-right:8px;color:#6366f1"></i>Attendance Report'+
          (teacherId && teachers[0] ? ' — '+_escH(teachers[0].name) : '')+'</h3>'+
        '<button onclick="document.getElementById(\'att-report-modal\').remove()" style="background:none;border:none;font-size:20px;color:#94a3b8;cursor:pointer">&times;</button>'+
      '</div>'+
      '<div style="padding:16px 24px;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;gap:12px;flex-shrink:0;flex-wrap:wrap">'+
        '<label style="font-size:13px;font-weight:600;color:#374151">Month:</label>'+
        '<input type="month" value="'+window._attRptMonth+'" id="att-rpt-month" class="form-control" style="max-width:180px" onchange="window._attRptMonth=this.value;window._refreshAttRpt()"/>'+
        '<button class="btn btn-secondary btn-sm" onclick="_printAttReport()"><i class="fas fa-print"></i> Print Report</button>'+
        '<button class="btn btn-secondary btn-sm" onclick="_exportAttCSV()"><i class="fas fa-file-csv"></i> Export CSV</button>'+
      '</div>'+
      '<div id="att-rpt-body" style="padding:20px 24px;flex:1;overflow-y:auto">'+buildReport()+'</div>'+
      '<div style="padding:14px 24px;border-top:1px solid #e2e8f0;display:flex;justify-content:flex-end;flex-shrink:0">'+
        '<button class="btn btn-secondary" onclick="document.getElementById(\'att-report-modal\').remove()">Close</button>'+
      '</div>'+
    '</div>';

  window._buildAttRpt = buildReport;
  window._refreshAttRpt = function() {
    var body = document.getElementById('att-rpt-body');
    if (body) body.innerHTML = buildReport();
    _mergeServerAtt(window._attRptMonth).then(function(changed) {
      var b = document.getElementById('att-rpt-body');
      if (changed && b) b.innerHTML = buildReport();
    });
  };
  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
  // Enrich with server GPS records, then refresh the table
  _mergeServerAtt(window._attRptMonth).then(function(changed) {
    var b = document.getElementById('att-rpt-body');
    if (changed && b) b.innerHTML = buildReport();
  });
};

window.openTeacherAttLog = function(teacherId, month) {
  var data = DB.get();
  var teacher = (data.users || []).find(function(u) { return u.id === teacherId; });
  if (!teacher) return;
  var recs = DB.getStaffAttendance(teacherId).filter(function(r) { return !month || (r.date && r.date.startsWith(month)); });
  recs.sort(function(a, b) { return (b.date||'').localeCompare(a.date||''); });

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'att-log-modal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;padding:20px';

  var statColor = { 'Present':'#10b981','Absent':'#ef4444','Half-Day':'#f59e0b','On-Leave':'#6366f1' };
  var rows = recs.length > 0
    ? recs.map(function(r) {
        var sc = statColor[r.status] || '#94a3b8';
        var locCell = '';
        var lat = r.checkInLat || r.check_in_lat;
        var lng = r.checkInLng || r.check_in_lng;
        var dist = r.distanceMeters != null ? r.distanceMeters : (r.distance_meters != null ? r.distance_meters : null);
        if (lat && lng) {
          var mapsUrl = 'https://maps.google.com/?q=' + lat + ',' + lng;
          var distLabel = dist != null ? dist + 'm from school' : 'GPS verified';
          locCell = '<a href="'+mapsUrl+'" target="_blank" rel="noopener" style="color:#1AA6CA;font-size:11px;font-weight:700;text-decoration:none;display:flex;align-items:center;gap:3px;white-space:nowrap">'+
            '<i class="fas fa-map-marker-alt"></i>'+distLabel+'</a>';
        } else {
          locCell = '<span style="color:#94a3b8;font-size:11px">—</span>';
        }
        return '<tr style="border-bottom:1px solid #f1f5f9">'+
          '<td style="padding:9px 12px;color:#374151;font-size:13px">'+formatDate(r.date)+'</td>'+
          '<td style="padding:9px 12px;text-align:center"><span style="background:'+sc+'22;color:'+sc+';padding:2px 10px;border-radius:6px;font-size:11px;font-weight:700">'+r.status+'</span></td>'+
          '<td style="padding:9px 12px;color:#475569;font-size:12px;text-align:center">'+(r.checkIn||r.check_in||'—')+'</td>'+
          '<td style="padding:9px 12px;color:#475569;font-size:12px;text-align:center">'+(r.checkOut||r.check_out||'—')+'</td>'+
          '<td style="padding:9px 12px;text-align:center">'+
            (r.lateArrival||r.late_arrival ? '<span style="background:#fff7ed;color:#f97316;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700"><i class="fas fa-clock"></i> Late</span>' : '<span style="color:#94a3b8;font-size:11px">—</span>')+
          '</td>'+
          '<td style="padding:9px 12px">'+locCell+'</td>'+
          '<td style="padding:9px 12px;color:#64748b;font-size:12px">'+_escH(r.note||'—')+(r.markedBy?' <span style="color:#94a3b8;font-style:italic">(by '+_escH(r.markedBy)+')</span>':'')+'</td>'+
          '<td style="padding:9px 12px;text-align:center;white-space:nowrap">'+
            '<button class="btn btn-xs" style="background:#eff6ff;color:#2563eb;border:none;margin-right:4px" onclick="openMarkAttendanceForm(\''+teacherId+'\',\''+r.id+'\',\''+r.date+'\',\''+r.status+'\',\''+(r.checkIn||r.check_in||'')+'\')" title="Edit"><i class="fas fa-edit"></i></button>'+
            '<button class="btn btn-xs btn-danger" onclick="deleteMarkedAttendance(\''+r.id+'\',\''+teacherId+'\')" title="Delete"><i class="fas fa-trash"></i></button>'+
          '</td>'+
        '</tr>';
      }).join('')
    : '<tr><td colspan="8" style="text-align:center;padding:24px;color:#94a3b8">No records found</td></tr>';

  overlay.innerHTML =
    '<div style="background:#fff;border-radius:16px;width:100%;max-width:920px;max-height:85vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,0.2)">'+
      '<div style="padding:16px 24px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;gap:12px;flex-wrap:wrap">'+
        '<h3 style="margin:0;font-size:15px;font-weight:800;color:#0F2050">Daily Log — '+_escH(teacher.name)+(month?' ('+_fmtMonth(month)+')':'')+'</h3>'+
        '<div style="display:flex;align-items:center;gap:10px">'+
          '<button class="btn btn-primary btn-sm" onclick="openMarkAttendanceForm(\''+teacherId+'\')"><i class="fas fa-calendar-plus" style="margin-right:6px"></i>Mark Attendance</button>'+
          '<button onclick="document.getElementById(\'att-log-modal\').remove()" style="background:none;border:none;font-size:20px;color:#94a3b8;cursor:pointer">&times;</button>'+
        '</div>'+
      '</div>'+
      '<div style="flex:1;overflow-y:auto">'+
        '<table style="width:100%;border-collapse:collapse;font-size:13px">'+
          '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
            '<th style="text-align:left;padding:9px 12px;color:#64748b;font-weight:700">Date</th>'+
            '<th style="text-align:center;padding:9px 12px;color:#64748b;font-weight:700">Status</th>'+
            '<th style="text-align:center;padding:9px 12px;color:#64748b;font-weight:700">Check In</th>'+
            '<th style="text-align:center;padding:9px 12px;color:#64748b;font-weight:700">Check Out</th>'+
            '<th style="text-align:center;padding:9px 12px;color:#64748b;font-weight:700">Late</th>'+
            '<th style="text-align:left;padding:9px 12px;color:#64748b;font-weight:700"><i class="fas fa-map-marker-alt" style="color:#10b981;margin-right:4px"></i>Location</th>'+
            '<th style="text-align:left;padding:9px 12px;color:#64748b;font-weight:700">Note</th>'+
            '<th style="text-align:center;padding:9px 12px;color:#64748b;font-weight:700">Actions</th>'+
          '</tr></thead>'+
          '<tbody>'+rows+'</tbody>'+
        '</table>'+
      '</div>'+
      '<div style="padding:12px 24px;border-top:1px solid #e2e8f0;display:flex;justify-content:flex-end;flex-shrink:0">'+
        '<button class="btn btn-secondary" onclick="document.getElementById(\'att-log-modal\').remove()">Close</button>'+
      '</div>'+
    '</div>';

  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
};

// Lets a Super Admin mark (or correct) a teacher's attendance directly —
// alongside the teacher's own GPS-validated self check-in flow, for cases
// like a forgotten check-in, an office-approved leave, or a data-entry fix.
window.openMarkAttendanceForm = function(teacherId, existingRecId, prefillDate, prefillStatus, prefillCheckIn) {
  var data = DB.get();
  var teacher = (data.users || []).find(function(u) { return u.id === teacherId; });
  if (!teacher) return;
  var isEdit = !!existingRecId;
  var existing = isEdit ? (DB.getStaffAttendance(teacherId) || []).find(function(r) { return r.id === existingRecId; }) : null;
  var today = new Date().toISOString().split('T')[0];

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'mark-att-modal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:10001;display:flex;align-items:center;justify-content:center;padding:20px';
  overlay.innerHTML =
    '<div style="background:#fff;border-radius:16px;width:100%;max-width:420px;box-shadow:0 20px 60px rgba(0,0,0,0.2)">'+
      '<div style="padding:16px 24px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between">'+
        '<h3 style="margin:0;font-size:15px;font-weight:800;color:#0F2050">'+(isEdit?'Edit':'Mark')+' Attendance — '+_escH(teacher.name)+'</h3>'+
        '<button onclick="document.getElementById(\'mark-att-modal\').remove()" style="background:none;border:none;font-size:20px;color:#94a3b8;cursor:pointer">&times;</button>'+
      '</div>'+
      '<div style="padding:20px 24px;display:flex;flex-direction:column;gap:14px">'+
        '<div><label class="form-label">Date *</label><input id="mat-date" class="form-control" type="date" value="'+(prefillDate||today)+'"'+(isEdit?' readonly':'')+'/></div>'+
        '<div><label class="form-label">Status *</label><select id="mat-status" class="form-control">'+
          ['Present','Absent','Half-Day','On-Leave'].map(function(s){return '<option value="'+s+'"'+(prefillStatus===s?' selected':'')+'>'+s+'</option>';}).join('')+
        '</select></div>'+
        '<div><label class="form-label">Check-In Time</label><input id="mat-checkin" class="form-control" type="time" value="'+_escH(prefillCheckIn||'')+'"/></div>'+
        '<div><label class="form-label">Note</label><textarea id="mat-note" class="form-control" rows="2" placeholder="Optional note...">'+_escH(existing?existing.note||'':'')+'</textarea></div>'+
      '</div>'+
      '<div style="padding:14px 24px;border-top:1px solid #e2e8f0;display:flex;justify-content:flex-end;gap:10px">'+
        '<button class="btn btn-secondary" onclick="document.getElementById(\'mark-att-modal\').remove()">Cancel</button>'+
        '<button class="btn btn-primary" onclick="saveMarkAttendance(\''+teacherId+'\',\''+(existingRecId||'')+'\')"><i class="fas fa-save" style="margin-right:6px"></i>Save</button>'+
      '</div>'+
    '</div>';
  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
};

// A record shown in the Daily Log may have originated from the teacher's
// GPS self-check-in, which lives in the server's staff_attendance table
// (merged in for display by _mergeServerAtt), not in the app_data blob that
// DB.updateStaffAttendance/deleteStaffAttendance write to. Editing/deleting
// only the local copy gets silently undone next time the two are merged —
// so push the same change to that table too. It's a best-effort, fire-and-
// forget sync: a 404/no-op there just means the record never had a
// self-check-in row (e.g. one a Super Admin created from scratch).
function _syncServerStaffAtt(method, id, body) {
  var token = localStorage.getItem('sk_session_token');
  if (!token) return;
  fetch('/api/staff-attendance/' + encodeURIComponent(id), {
    method: method,
    headers: Object.assign({ 'Authorization': 'Bearer ' + token }, body ? { 'Content-Type': 'application/json' } : {}),
    body: body ? JSON.stringify(body) : undefined
  }).catch(function() {});
}

window.saveMarkAttendance = function(teacherId, existingRecId) {
  var date = document.getElementById('mat-date').value;
  var status = document.getElementById('mat-status').value;
  var checkIn = document.getElementById('mat-checkin').value;
  var note = (document.getElementById('mat-note').value || '').trim();
  if (!date) { showToast('Date is required', 'error'); return; }

  var recs = DB.getStaffAttendance(teacherId) || [];
  var existing = existingRecId
    ? recs.find(function(r) { return r.id === existingRecId; })
    : recs.find(function(r) { return r.date === date; });
  var markedBy = (Session.current() || {}).name || 'Super Admin';

  if (existing) {
    DB.updateStaffAttendance(existing.id, { status: status, checkIn: checkIn, note: note, markedBy: markedBy });
    _syncServerStaffAtt('PUT', existing.id, { status: status, checkIn: checkIn, note: note });
    showToast('Attendance updated', 'success');
  } else {
    DB.addStaffAttendance({ id: 'sa_'+Date.now(), teacherId: teacherId, date: date, status: status, checkIn: checkIn, note: note, markedBy: markedBy, createdAt: new Date().toISOString() });
    showToast('Attendance marked', 'success');
  }

  var markModal = document.getElementById('mark-att-modal'); if (markModal) markModal.remove();
  var logModal = document.getElementById('att-log-modal'); if (logModal) logModal.remove();
  openTeacherAttLog(teacherId, window._attRptMonth || '');
};

window.deleteMarkedAttendance = function(recId, teacherId) {
  confirmDialog('Delete this attendance record?', function() {
    DB.deleteStaffAttendance(recId);
    _syncServerStaffAtt('DELETE', recId);
    showToast('Attendance record deleted', 'success');
    var logModal = document.getElementById('att-log-modal'); if (logModal) logModal.remove();
    openTeacherAttLog(teacherId, window._attRptMonth || '');
  });
};

window._printAttReport = function() {
  var month = window._attRptMonth || '';
  var data = DB.get();
  var teachers = (data.users || []).filter(function(u) { return u.role === 'subadmin' && !u.deleted; });
  var rows = teachers.map(function(t) {
    var recs = DB.getStaffAttendance(t.id).filter(function(r) { return !month || (r.date && r.date.startsWith(month)); });
    var present = recs.filter(function(r) { return r.status === 'Present'; }).length;
    var absent = recs.filter(function(r) { return r.status === 'Absent'; }).length;
    var halfDay = recs.filter(function(r) { return r.status === 'Half-Day'; }).length;
    var late = recs.filter(function(r) { return r.lateArrival; }).length;
    var total = recs.length;
    var pct = total ? Math.round((present + halfDay * 0.5) / total * 100) : 0;
    return '<tr><td>'+_escH(t.name)+'</td><td>'+_escH(t.designation||'-')+'</td><td>'+present+'</td><td>'+absent+'</td><td>'+halfDay+'</td><td>'+late+'</td><td>'+pct+'%</td></tr>';
  }).join('');
  // Daily detail with check-in location for each staff member
  var nameById = {};
  teachers.forEach(function(t) { nameById[t.id] = t.name; });
  var allRecs = [];
  teachers.forEach(function(t) {
    DB.getStaffAttendance(t.id).filter(function(r) { return !month || (r.date && r.date.startsWith(month)); })
      .forEach(function(r) { allRecs.push(r); });
  });
  allRecs.sort(function(a, b) { return (a.date||'').localeCompare(b.date||'') || (nameById[a.teacherId]||'').localeCompare(nameById[b.teacherId]||''); });
  var detailRows = allRecs.map(function(r) {
    var loc = _attLocText(r);
    var locCell = loc
      ? loc.coords + (loc.dist != null ? '<br/><span style="color:#10b981;font-weight:700">'+Math.round(loc.dist)+'m from school</span>' : '')
      : '<span style="color:#999">Not recorded</span>';
    return '<tr>'+
      '<td>'+formatDate(r.date)+'</td>'+
      '<td>'+_escH(nameById[r.teacherId]||'-')+'</td>'+
      '<td>'+_escH(r.status||'-')+'</td>'+
      '<td>'+(r.checkIn||'—')+'</td>'+
      '<td>'+(r.checkOut||'—')+'</td>'+
      '<td>'+(r.lateArrival?'Yes':'—')+'</td>'+
      '<td style="font-size:11px">'+locCell+'</td>'+
      '<td style="font-size:11px">'+_escH(r.note||'—')+'</td>'+
    '</tr>';
  }).join('');
  var meta = DB.getMeta();
  var lh = _skLetterhead(meta, 'STAFF ATTENDANCE REPORT', 'Period: '+_fmtMonth(month)+'&nbsp;&nbsp;|&nbsp;&nbsp;Generated: '+new Date().toLocaleDateString('en-IN'));
  var win = window.open('', '_blank');
  win.document.write('<!DOCTYPE html><html><head><title>Attendance Report</title>'+SCHOOL_PRINT_FONTS_HTML+'<style>'+
    lh.css+
    'tr:nth-child(even){background:#f9fafb}'+
    'h3.sk-sec{font-size:13px;color:#0F2050;margin:26px 0 10px;border-bottom:2px solid #e2e8f0;padding-bottom:6px}'+
    '@media print{.noprint{display:none}}'+
    '</style></head><body>'+
    '<div class="page-wrap">'+
    lh.header+
    '<div class="sk-body">'+
    '<h3 class="sk-sec">Monthly Summary</h3>'+
    '<table><thead><tr><th>Teacher</th><th>Designation</th><th>Present</th><th>Absent</th><th>Half-Day</th><th>Late</th><th>Attendance%</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<h3 class="sk-sec">Daily Log with Check-In Location</h3>'+
    '<table><thead><tr><th>Date</th><th>Teacher</th><th>Status</th><th>Check In</th><th>Check Out</th><th>Late</th><th>Location (Lat, Lng)</th><th>Note</th></tr></thead><tbody>'+
    (detailRows || '<tr><td colspan="8" style="text-align:center;color:#999">No records for this month</td></tr>')+'</tbody></table>'+
    '<div class="footer-note">Computer-generated attendance report — '+(meta.schoolName||'SuperKids India Preschool')+'</div>'+
    '</div>'+
    '</div>'+
    '<script>window.onload=function(){var p=function(){window.print()};if(document.fonts&&document.fonts.ready){document.fonts.ready.then(function(){setTimeout(p,250)})}else{setTimeout(p,400)}}<\/script>'+
    '</body></html>');
  win.document.close();
};

window._exportAttCSV = function() {
  var month = window._attRptMonth || '';
  var data = DB.get();
  var teachers = (data.users || []).filter(function(u) { return u.role === 'subadmin' && !u.deleted; });
  var nameById = {};
  teachers.forEach(function(t) { nameById[t.id] = t.name; });
  var allRecs = [];
  teachers.forEach(function(t) {
    DB.getStaffAttendance(t.id).filter(function(r) { return !month || (r.date && r.date.startsWith(month)); })
      .forEach(function(r) { allRecs.push(r); });
  });
  allRecs.sort(function(a, b) { return (a.date||'').localeCompare(b.date||'') || (nameById[a.teacherId]||'').localeCompare(nameById[b.teacherId]||''); });
  function q(v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  var lines = ['Date,Teacher,Status,Check In,Check Out,Late,Latitude,Longitude,Distance From School (m),Location Verified,Note'];
  allRecs.forEach(function(r) {
    var loc = _attLocText(r);
    lines.push([
      r.date || '', nameById[r.teacherId] || '', r.status || '', r.checkIn || '', r.checkOut || '',
      r.lateArrival ? 'Yes' : 'No',
      loc ? loc.lat : '', loc ? loc.lng : '',
      loc && loc.dist != null ? Math.round(loc.dist) : '',
      loc ? 'Yes' : 'No',
      r.note || ''
    ].map(q).join(','));
  });
  var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'staff-attendance-' + (month || 'all') + '.csv';
  document.body.appendChild(a);
  a.click();
  setTimeout(function() { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  showToast('CSV downloaded with location data', 'success');
};

// ==================== EXIT MANAGEMENT ====================
window.openExitManagement = function(teacherId) {
  var data = DB.get();
  var teacher = (data.users || []).find(function(u) { return u.id === teacherId; });
  if (!teacher) return;
  var exitRec = (DB.getStaffExitRecords(teacherId) || [])[0];

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'exit-mgmt-modal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px';

  var status = exitRec ? exitRec.exitStatus : 'Active';
  var statusColors = { Active:'#10b981', Resigned:'#f59e0b', Terminated:'#ef4444', Relieved:'#6366f1', Archived:'#94a3b8' };
  var sc = statusColors[status] || '#94a3b8';

  var ffItems = exitRec && exitRec.ffItems ? exitRec.ffItems : [
    { label: 'Salary Settlement', status: 'Pending', amount: '' },
    { label: 'Leave Encashment', status: 'Pending', amount: '' },
    { label: 'PF Settlement', status: 'Pending', amount: '' },
    { label: 'Gratuity', status: 'Pending', amount: '' },
    { label: 'Bonus/Incentives', status: 'Pending', amount: '' },
    { label: 'Asset Return', status: 'Pending', amount: '' }
  ];

  var ffRows = ffItems.map(function(item, i) {
    return '<tr>'+
      '<td style="padding:10px 12px;color:#374151;font-size:13px">'+_escH(item.label)+'</td>'+
      '<td style="padding:10px 12px">'+
        '<select id="ff_status_'+i+'" class="form-control" style="font-size:12px">'+
          ['Pending','In-Progress','Done'].map(function(s) { return '<option value="'+s+'"'+(item.status===s?' selected':'')+'>'+s+'</option>'; }).join('')+
        '</select>'+
      '</td>'+
      '<td style="padding:10px 12px"><input id="ff_amount_'+i+'" class="form-control" placeholder="₹ Amount" value="'+_escH(item.amount||'')+'" style="font-size:12px"/></td>'+
    '</tr>';
  }).join('');

  overlay.innerHTML =
    '<div style="background:#fff;border-radius:16px;width:100%;max-width:860px;max-height:92vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,0.2)">'+
      '<div style="padding:18px 24px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;flex-shrink:0">'+
        '<div>'+
          '<h3 style="margin:0;font-size:16px;font-weight:800;color:#0F2050"><i class="fas fa-sign-out-alt" style="margin-right:8px;color:#ef4444"></i>Exit Management — '+_escH(teacher.name)+'</h3>'+
          '<div style="font-size:12px;margin-top:4px"><span style="background:'+sc+'22;color:'+sc+';padding:2px 10px;border-radius:6px;font-size:11px;font-weight:700">'+status+'</span></div>'+
        '</div>'+
        '<button onclick="document.getElementById(\'exit-mgmt-modal\').remove()" style="background:none;border:none;font-size:20px;color:#94a3b8;cursor:pointer">&times;</button>'+
      '</div>'+

      '<div style="flex:1;overflow-y:auto;padding:20px 24px">'+

        '<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:16px 20px;margin-bottom:16px">'+
          '<h4 style="margin:0 0 12px;font-size:13px;font-weight:800;color:#b91c1c"><i class="fas fa-file-alt" style="margin-right:6px"></i>Resignation Details</h4>'+
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">'+
            '<div><label class="form-label" style="font-size:11px">Exit Type</label>'+
              '<select id="exit-type" class="form-control" style="font-size:12px">'+
                ['Resignation','Termination','Retirement','End of Contract'].map(function(t) {
                  return '<option value="'+t+'"'+(exitRec&&exitRec.exitType===t?' selected':'')+'>'+t+'</option>';
                }).join('')+
              '</select>'+
            '</div>'+
            '<div><label class="form-label" style="font-size:11px">Resignation Date</label>'+
              '<input id="exit-res-date" class="form-control" type="date" value="'+(exitRec&&exitRec.resignationDate||'')+'" style="font-size:12px"/>'+
            '</div>'+
            '<div><label class="form-label" style="font-size:11px">Last Working Date</label>'+
              '<input id="exit-lwd" class="form-control" type="date" value="'+(exitRec&&exitRec.lastWorkingDate||'')+'" style="font-size:12px"/>'+
            '</div>'+
          '</div>'+
          '<div style="margin-top:10px"><label class="form-label" style="font-size:11px">Reason / Comments</label>'+
            '<textarea id="exit-reason" class="form-control" rows="2" style="font-size:12px;resize:none">'+(exitRec&&exitRec.reason||'')+'</textarea>'+
          '</div>'+
          '<div style="margin-top:10px"><label class="form-label" style="font-size:11px">Exit Status</label>'+
            '<select id="exit-status" class="form-control" style="font-size:12px;max-width:200px">'+
              ['Active','Resigned','Terminated','Relieved','Archived'].map(function(s) {
                return '<option value="'+s+'"'+(status===s?' selected':'')+'>'+s+'</option>';
              }).join('')+
            '</select>'+
          '</div>'+
        '</div>'+

        '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:16px 20px;margin-bottom:16px">'+
          '<h4 style="margin:0 0 12px;font-size:13px;font-weight:800;color:#1e40af"><i class="fas fa-calendar-check" style="margin-right:6px"></i>Notice Period & Relieving</h4>'+
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">'+
            '<div><label class="form-label" style="font-size:11px">Notice Period (days)</label>'+
              '<input id="exit-notice" class="form-control" type="number" min="0" value="'+(exitRec&&exitRec.noticePeriodDays||30)+'" style="font-size:12px"/>'+
            '</div>'+
            '<div><label class="form-label" style="font-size:11px">Notice Serving Status</label>'+
              '<select id="exit-notice-status" class="form-control" style="font-size:12px">'+
                ['Full Notice','Partial Notice','Buyout'].map(function(s) {
                  return '<option value="'+s+'"'+(exitRec&&exitRec.noticeStatus===s?' selected':'')+'>'+s+'</option>';
                }).join('')+
              '</select>'+
            '</div>'+
            '<div><label class="form-label" style="font-size:11px">Relieving Letter Issued</label>'+
              '<select id="exit-rel-letter" class="form-control" style="font-size:12px">'+
                ['Pending','Issued'].map(function(s) {
                  return '<option value="'+s+'"'+(exitRec&&exitRec.relievingLetter===s?' selected':'')+'>'+s+'</option>';
                }).join('')+
              '</select>'+
            '</div>'+
          '</div>'+
        '</div>'+

        '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:16px 20px;margin-bottom:16px">'+
          '<h4 style="margin:0 0 12px;font-size:13px;font-weight:800;color:#065f46"><i class="fas fa-rupee-sign" style="margin-right:6px"></i>Full & Final Settlement</h4>'+
          '<div style="border:1px solid #d1fae5;border-radius:8px;overflow:hidden">'+
            '<table style="width:100%;border-collapse:collapse;font-size:12px">'+
              '<thead><tr style="background:#ecfdf5;border-bottom:1px solid #d1fae5">'+
                '<th style="padding:8px 12px;text-align:left;color:#065f46;font-weight:700">Component</th>'+
                '<th style="padding:8px 12px;text-align:center;color:#065f46;font-weight:700">Status</th>'+
                '<th style="padding:8px 12px;text-align:left;color:#065f46;font-weight:700">Amount (₹)</th>'+
              '</tr></thead>'+
              '<tbody>'+ffRows+'</tbody>'+
            '</table>'+
          '</div>'+
          '<div style="margin-top:10px"><label class="form-label" style="font-size:11px">F&F Settlement Date</label>'+
            '<input id="exit-ff-date" class="form-control" type="date" value="'+(exitRec&&exitRec.ffSettlementDate||'')+'" style="font-size:12px;max-width:200px"/>'+
          '</div>'+
        '</div>'+

        '<div><label class="form-label" style="font-size:12px;font-weight:700">Additional Notes</label>'+
          '<textarea id="exit-notes" class="form-control" rows="2" placeholder="Any additional remarks..." style="font-size:12px;resize:none">'+(exitRec&&exitRec.notes||'')+'</textarea>'+
        '</div>'+

      '</div>'+

      '<div style="padding:14px 24px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;flex-shrink:0">'+
        '<div>'+
          (exitRec && exitRec.exitStatus !== 'Active' ?
            '<button class="btn btn-sm" style="background:#fff7ed;color:#f97316;border:1px solid #fed7aa" onclick="generateExitLetter(\''+teacherId+'\')"><i class="fas fa-file-download"></i> Generate Relieving Letter</button>' : '')+
        '</div>'+
        '<div style="display:flex;gap:10px">'+
          '<button class="btn btn-secondary" onclick="document.getElementById(\'exit-mgmt-modal\').remove()">Cancel</button>'+
          '<button class="btn btn-primary" onclick="_saveExitRecord(\''+teacherId+'\')"><i class="fas fa-save"></i> Save</button>'+
        '</div>'+
      '</div>'+
    '</div>';

  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
};

window._saveExitRecord = function(teacherId) {
  var ffLabels = ['Salary Settlement','Leave Encashment','PF Settlement','Gratuity','Bonus/Incentives','Asset Return'];
  var ffItems = ffLabels.map(function(label, i) {
    return {
      label: label,
      status: (document.getElementById('ff_status_'+i) || {}).value || 'Pending',
      amount: (document.getElementById('ff_amount_'+i) || {}).value || ''
    };
  });

  var exitStatus = document.getElementById('exit-status').value;
  var existing = (DB.getStaffExitRecords(teacherId) || [])[0];

  var record = {
    id: existing ? existing.id : 'exit_'+Date.now()+'_'+Math.random().toString(36).slice(2,5),
    teacherId: teacherId,
    exitType: document.getElementById('exit-type').value,
    resignationDate: document.getElementById('exit-res-date').value,
    lastWorkingDate: document.getElementById('exit-lwd').value,
    reason: document.getElementById('exit-reason').value,
    exitStatus: exitStatus,
    noticePeriodDays: parseInt(document.getElementById('exit-notice').value) || 30,
    noticeStatus: document.getElementById('exit-notice-status').value,
    relievingLetter: document.getElementById('exit-rel-letter').value,
    ffItems: ffItems,
    ffSettlementDate: document.getElementById('exit-ff-date').value,
    notes: document.getElementById('exit-notes').value,
    updatedBy: Session.current() ? Session.current().id : '',
    createdAt: existing ? existing.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (existing) {
    DB.updateStaffExitRecord(existing.id, record);
  } else {
    DB.addStaffExitRecord(record);
  }

  if (exitStatus === 'Resigned' || exitStatus === 'Terminated' || exitStatus === 'Archived') {
    DB.updateUser(teacherId, { active: false, employmentStatus: exitStatus });
  } else if (exitStatus === 'Active') {
    DB.updateUser(teacherId, { active: true, employmentStatus: 'Active' });
  }

  document.getElementById('exit-mgmt-modal').remove();
  showToast('Exit record saved!', 'success');
  renderTeachers();
};

window.generateExitLetter = function(teacherId) {
  var data = DB.get();
  var teacher = (data.users || []).find(function(u) { return u.id === teacherId; });
  if (!teacher) return;
  var exitRec = (DB.getStaffExitRecords(teacherId) || [])[0];
  var meta = DB.getMeta();
  var schoolName = meta.name || 'SuperKids India Preschool';
  var today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  var lwd = exitRec && exitRec.lastWorkingDate ? new Date(exitRec.lastWorkingDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : today;
  var joining = teacher.joiningDate ? new Date(teacher.joiningDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : '-';

  var lh = _skLetterhead(meta, 'RELIEVING LETTER', 'Date: '+today+'&nbsp;&nbsp;|&nbsp;&nbsp;Ref: '+_escH(teacher.empId||teacher.id)+'/REL/'+new Date().getFullYear());
  var win = window.open('', '_blank');
  win.document.write('<!DOCTYPE html><html><head><title>Relieving Letter — '+_escH(teacher.name)+'</title>'+SCHOOL_PRINT_FONTS_HTML+'<style>'+
    lh.css+
    'p{margin-bottom:14px}'+
    '</style></head><body>'+
    '<div class="page-wrap">'+
    lh.header+
    '<div class="sk-body">'+
      '<div style="background:#f9f6f0;border-left:3px solid #D4A017;padding:10px 14px;border-radius:4px;margin-bottom:20px;font-size:12px">'+
        '<strong>To:</strong> '+_escH(teacher.name)+'&nbsp;&nbsp;|&nbsp;&nbsp;<strong>Emp ID:</strong> '+_escH(teacher.empId||teacher.id)+'&nbsp;&nbsp;|&nbsp;&nbsp;<strong>Designation:</strong> '+_escH(teacher.designation||'Teacher')+
      '</div>'+
      '<p>To Whom It May Concern,</p>'+
      '<p>This is to certify that <strong>'+_escH(teacher.name)+'</strong>, Employee ID: <strong>'+_escH(teacher.empId||teacher.id)+'</strong>, was employed with <strong>'+_escH(schoolName)+'</strong> as <strong>'+_escH(teacher.designation||'Teacher')+'</strong> from <strong>'+joining+'</strong> to <strong>'+lwd+'</strong>.</p>'+
      '<p>'+_escH(teacher.name)+' has been relieved from their duties effective <strong>'+lwd+'</strong> following '+(exitRec&&exitRec.exitType ? exitRec.exitType.toLowerCase() : 'separation')+'. During their tenure, they have discharged their responsibilities sincerely and diligently.</p>'+
      '<p>We wish them all the best in their future endeavours.</p>'+
      '<div class="signature">'+
        '<p>Yours faithfully,</p><br><br>'+
        '<p style="font-weight:700">______________________________</p>'+
        '<p style="font-weight:700">Principal / HR Manager</p>'+
        '<p style="color:#666">'+_escH(schoolName)+'</p>'+
      '</div>'+
      '<div class="footer-note">This is a computer-generated document. For queries contact '+_escH(meta.schoolEmail||'')+'</div>'+
    '</div>'+
    '</div>'+
    '<script>window.onload=function(){var p=function(){window.print()};if(document.fonts&&document.fonts.ready){document.fonts.ready.then(function(){setTimeout(p,250)})}else{setTimeout(p,400)}}<\/script>'+
    '</body></html>');
  win.document.close();

  DB.addHRLetter({
    id: 'rl_'+Date.now(),
    teacherId: teacherId,
    type: 'Relieving Letter',
    issuedDate: new Date().toISOString().slice(0,10),
    issuedBy: Session.current() ? Session.current().id : '',
    createdAt: new Date().toISOString()
  });
};

// ==================== QUICK ACTIONS PANEL ====================
window._tchQuickActions = function(teacherId) {
  var data = DB.get();
  var teacher = (data.users || []).find(function(u) { return u.id === teacherId; });
  if (!teacher) return;
  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'tch-quick-modal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px';
  overlay.innerHTML =
    '<div style="background:#fff;border-radius:16px;width:100%;max-width:500px;box-shadow:0 20px 60px rgba(0,0,0,0.2)">'+
      '<div style="padding:16px 24px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between">'+
        '<div>'+
          '<div style="font-size:15px;font-weight:800;color:#0F2050">'+_escH(teacher.name)+'</div>'+
          '<div style="font-size:11px;color:#94a3b8">'+_escH(teacher.designation||'Teacher')+' • '+_escH(teacher.empId||'')+'</div>'+
        '</div>'+
        '<button onclick="document.getElementById(\'tch-quick-modal\').remove()" style="background:none;border:none;font-size:20px;color:#94a3b8;cursor:pointer">&times;</button>'+
      '</div>'+
      '<div style="padding:20px 24px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">'+
        '<button onclick="document.getElementById(\'tch-quick-modal\').remove();openTeacherOnboarding(\''+teacherId+'\')" style="padding:16px;display:flex;flex-direction:column;align-items:center;gap:8px;border-radius:12px;border:1px solid #e2e8f0;background:#f8fafc;cursor:pointer">'+
          '<i class="fas fa-user-edit" style="font-size:20px;color:#6366f1"></i><span style="font-size:12px;font-weight:700;color:#374151">Edit Profile</span>'+
        '</button>'+
        '<button onclick="document.getElementById(\'tch-quick-modal\').remove();openTeacherLetters(\''+teacherId+'\')" style="padding:16px;display:flex;flex-direction:column;align-items:center;gap:8px;border-radius:12px;border:1px solid #e2e8f0;background:#f8fafc;cursor:pointer">'+
          '<i class="fas fa-envelope-open-text" style="font-size:20px;color:#0ea5e9"></i><span style="font-size:12px;font-weight:700;color:#374151">HR Letters</span>'+
        '</button>'+
        '<button onclick="document.getElementById(\'tch-quick-modal\').remove();openTeacherSalary(\''+teacherId+'\')" style="padding:16px;display:flex;flex-direction:column;align-items:center;gap:8px;border-radius:12px;border:1px solid #e2e8f0;background:#f8fafc;cursor:pointer">'+
          '<i class="fas fa-rupee-sign" style="font-size:20px;color:#10b981"></i><span style="font-size:12px;font-weight:700;color:#374151">Salary</span>'+
        '</button>'+
        '<button onclick="document.getElementById(\'tch-quick-modal\').remove();openTeacherLeaveAdmin(\''+teacherId+'\')" style="padding:16px;display:flex;flex-direction:column;align-items:center;gap:8px;border-radius:12px;border:1px solid #e2e8f0;background:#f8fafc;cursor:pointer">'+
          '<i class="fas fa-umbrella-beach" style="font-size:20px;color:#f59e0b"></i><span style="font-size:12px;font-weight:700;color:#374151">Leaves</span>'+
        '</button>'+
        '<button onclick="document.getElementById(\'tch-quick-modal\').remove();openAttendanceReport(\''+teacherId+'\')" style="padding:16px;display:flex;flex-direction:column;align-items:center;gap:8px;border-radius:12px;border:1px solid #e2e8f0;background:#f8fafc;cursor:pointer">'+
          '<i class="fas fa-fingerprint" style="font-size:20px;color:#8b5cf6"></i><span style="font-size:12px;font-weight:700;color:#374151">Attendance</span>'+
        '</button>'+
        '<button onclick="document.getElementById(\'tch-quick-modal\').remove();openExitManagement(\''+teacherId+'\')" style="padding:16px;display:flex;flex-direction:column;align-items:center;gap:8px;border-radius:12px;border:1px solid #fecaca;background:#fef2f2;cursor:pointer">'+
          '<i class="fas fa-sign-out-alt" style="font-size:20px;color:#ef4444"></i><span style="font-size:12px;font-weight:700;color:#ef4444">Exit</span>'+
        '</button>'+
      '</div>'+
      '<div style="padding:12px 24px;border-top:1px solid #e2e8f0;display:flex;gap:8px;justify-content:flex-end">'+
        '<button class="btn btn-secondary btn-sm" onclick="document.getElementById(\'tch-quick-modal\').remove();openStaffRequestsInbox()"><i class="fas fa-inbox"></i> View Staff Requests</button>'+
      '</div>'+
    '</div>';
  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
};

// ==================== STAFF REQUESTS INBOX ====================
window.openStaffRequestsInbox = function() {
  var data = DB.get();
  var users = data.users || [];
  function _name(id) { var u = users.find(function(u){ return u.id === id; }); return u ? u.name : id; }

  var tabs = ['Profile Changes','Attendance Corrections','Document Requests','Resignations'];
  var activeTab = window._srTab || 'Profile Changes';

  var pcr = (DB.getProfileChangeRequests ? DB.getProfileChangeRequests() : []).slice().reverse();
  var acr = (DB.getAttendanceCorrectionRequests ? DB.getAttendanceCorrectionRequests() : []).slice().reverse();
  var docR = (DB.getHRDocumentRequests ? DB.getHRDocumentRequests() : []).slice().reverse();
  var resign = (DB.getResignationRecords ? DB.getResignationRecords() : []).slice().reverse();

  function _badge(status) {
    var m = { Pending:'#fef3c7:#92400e', Approved:'#d1fae5:#065f46', Rejected:'#fee2e2:#991b1b', Fulfilled:'#d1fae5:#065f46', Reviewed:'#dbeafe:#1e40af' };
    var p = (m[status]||'#f1f5f9:#475569').split(':');
    return '<span style="background:'+p[0]+';color:'+p[1]+';padding:2px 9px;border-radius:6px;font-size:11px;font-weight:700">'+_escH(status)+'</span>';
  }

  var pcrRows = pcr.map(function(r) {
    var changes = r.changes || {};
    var changedFields = Object.keys(changes).map(function(k){ return _escH(k)+': <em>'+_escH(changes[k])+'</em>'; }).join(', ');
    return '<tr style="border-bottom:1px solid #f1f5f9">'+
      '<td style="padding:10px 12px;font-weight:700;color:#0F2050">'+_escH(_name(r.teacherId))+'</td>'+
      '<td style="padding:10px 12px;color:#64748b;font-size:12px">'+changedFields+'</td>'+
      '<td style="padding:10px 12px;color:#94a3b8;font-size:12px">'+(r.requestedAt||'').slice(0,10)+'</td>'+
      '<td style="padding:10px 12px">'+_badge(r.status||'Pending')+'</td>'+
      '<td style="padding:10px 12px;text-align:right">'+
        (r.status==='Pending'
          ? '<button class="btn btn-sm btn-primary" onclick="_reviewProfileRequest(\''+r.id+'\',\'Approved\')" style="margin-right:4px">Approve</button><button class="btn btn-sm btn-danger" onclick="_reviewProfileRequest(\''+r.id+'\',\'Rejected\')">Reject</button>'
          : '<span style="color:#94a3b8;font-size:12px">Reviewed</span>')
      +'</td>'+
    '</tr>';
  }).join('') || '<tr><td colspan="5" style="padding:32px;text-align:center;color:#94a3b8">No profile change requests</td></tr>';

  var acrRows = acr.map(function(r) {
    return '<tr style="border-bottom:1px solid #f1f5f9">'+
      '<td style="padding:10px 12px;font-weight:700;color:#0F2050">'+_escH(_name(r.teacherId))+'</td>'+
      '<td style="padding:10px 12px;color:#64748b">'+(r.date||'—')+'</td>'+
      '<td style="padding:10px 12px;color:#64748b">'+_escH(r.requestedStatus||'—')+' (was: '+_escH(r.currentStatus||'—')+')</td>'+
      '<td style="padding:10px 12px;color:#64748b;font-size:12px">'+_escH(r.reason||'—')+'</td>'+
      '<td style="padding:10px 12px">'+_badge(r.status||'Pending')+'</td>'+
      '<td style="padding:10px 12px;text-align:right">'+
        (r.status==='Pending'
          ? '<button class="btn btn-sm btn-primary" onclick="_reviewAttendanceCorrection(\''+r.id+'\',\'Approved\')" style="margin-right:4px">Approve</button><button class="btn btn-sm btn-danger" onclick="_reviewAttendanceCorrection(\''+r.id+'\',\'Rejected\')">Reject</button>'
          : '<span style="color:#94a3b8;font-size:12px">Reviewed</span>')
      +'</td>'+
    '</tr>';
  }).join('') || '<tr><td colspan="6" style="padding:32px;text-align:center;color:#94a3b8">No attendance correction requests</td></tr>';

  var docRows = docR.map(function(r) {
    return '<tr style="border-bottom:1px solid #f1f5f9">'+
      '<td style="padding:10px 12px;font-weight:700;color:#0F2050">'+_escH(_name(r.teacherId))+'</td>'+
      '<td style="padding:10px 12px;color:#64748b">'+_escH(r.docType||'—')+'</td>'+
      '<td style="padding:10px 12px;color:#64748b;font-size:12px">'+_escH(r.purpose||'—')+'</td>'+
      '<td style="padding:10px 12px;color:#94a3b8;font-size:12px">'+(r.requestedAt||'').slice(0,10)+'</td>'+
      '<td style="padding:10px 12px">'+_badge(r.status||'Pending')+'</td>'+
      '<td style="padding:10px 12px;text-align:right">'+
        (r.status==='Pending'
          ? '<button class="btn btn-sm btn-primary" onclick="_fulfillDocRequest(\''+r.id+'\')">Fulfill</button>'
          : '<span style="color:#94a3b8;font-size:12px">Done</span>')
      +'</td>'+
    '</tr>';
  }).join('') || '<tr><td colspan="6" style="padding:32px;text-align:center;color:#94a3b8">No document requests</td></tr>';

  var resignRows = resign.map(function(r) {
    return '<tr style="border-bottom:1px solid #f1f5f9">'+
      '<td style="padding:10px 12px;font-weight:700;color:#0F2050">'+_escH(_name(r.teacherId))+'</td>'+
      '<td style="padding:10px 12px;color:#64748b">'+(r.submittedDate||'—')+'</td>'+
      '<td style="padding:10px 12px;color:#64748b">'+(r.lastWorkingDay||'—')+'</td>'+
      '<td style="padding:10px 12px;color:#64748b;font-size:12px">'+_escH(r.reason||'—')+'</td>'+
      '<td style="padding:10px 12px">'+_badge(r.status||'Pending')+'</td>'+
      '<td style="padding:10px 12px;text-align:right">'+
        (r.status==='Pending'
          ? '<button class="btn btn-sm btn-primary" onclick="_openResignationReview(\''+r.id+'\')"><i class="fas fa-eye"></i> Review</button>'
          : '<span style="color:#94a3b8;font-size:12px">Reviewed</span>')
      +'</td>'+
    '</tr>';
  }).join('') || '<tr><td colspan="6" style="padding:32px;text-align:center;color:#94a3b8">No resignation requests</td></tr>';

  var tabContent = {
    'Profile Changes':
      '<table style="width:100%;border-collapse:collapse;font-size:13px">'+
        '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Employee</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Requested Changes</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Date</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Status</th>'+
          '<th style="padding:10px 12px"></th>'+
        '</tr></thead><tbody>'+pcrRows+'</tbody></table>',
    'Attendance Corrections':
      '<table style="width:100%;border-collapse:collapse;font-size:13px">'+
        '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Employee</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Date</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Correction</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Reason</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Status</th>'+
          '<th style="padding:10px 12px"></th>'+
        '</tr></thead><tbody>'+acrRows+'</tbody></table>',
    'Document Requests':
      '<table style="width:100%;border-collapse:collapse;font-size:13px">'+
        '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Employee</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Document Type</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Purpose</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Date</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Status</th>'+
          '<th style="padding:10px 12px"></th>'+
        '</tr></thead><tbody>'+docRows+'</tbody></table>',
    'Resignations':
      '<table style="width:100%;border-collapse:collapse;font-size:13px">'+
        '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Employee</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Submitted</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Last Working Day</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Reason</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Status</th>'+
          '<th style="padding:10px 12px"></th>'+
        '</tr></thead><tbody>'+resignRows+'</tbody></table>'
  };

  var pcrCount = pcr.filter(function(r){ return r.status==='Pending'; }).length;
  var acrCount = acr.filter(function(r){ return r.status==='Pending'; }).length;
  var docCount = docR.filter(function(r){ return r.status==='Pending'; }).length;
  var resCount = resign.filter(function(r){ return r.status==='Pending'; }).length;
  var counts = { 'Profile Changes': pcrCount, 'Attendance Corrections': acrCount, 'Document Requests': docCount, 'Resignations': resCount };

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'staff-requests-modal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:40px 20px;overflow-y:auto';
  overlay.innerHTML =
    '<div style="background:#fff;border-radius:16px;width:100%;max-width:860px;box-shadow:0 20px 60px rgba(0,0,0,0.2)">'+
      '<div style="padding:20px 24px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between">'+
        '<div style="font-size:18px;font-weight:800;color:#0F2050"><i class="fas fa-inbox" style="color:#6366f1;margin-right:8px"></i>Staff Requests Inbox</div>'+
        '<button onclick="document.getElementById(\'staff-requests-modal\').remove()" style="background:none;border:none;font-size:20px;color:#94a3b8;cursor:pointer">&times;</button>'+
      '</div>'+
      '<div style="padding:16px 24px;border-bottom:1px solid #e2e8f0;display:flex;gap:4px;flex-wrap:wrap">'+
        tabs.map(function(t){
          var cnt = counts[t];
          var badge = cnt > 0 ? '<span style="background:#ef4444;color:#fff;border-radius:9px;font-size:10px;font-weight:800;padding:1px 6px;margin-left:5px">'+cnt+'</span>' : '';
          var active = t === activeTab;
          return '<button onclick="window._srTab=\''+t+'\';openStaffRequestsInbox()" style="padding:7px 14px;border-radius:8px;border:none;cursor:pointer;font-size:13px;font-weight:600;background:'+(active?'#6366f1':'#f1f5f9')+';color:'+(active?'#fff':'#475569')+'">'+t+badge+'</button>';
        }).join('')+
      '</div>'+
      '<div style="padding:20px 24px;overflow-x:auto">'+
        tabContent[activeTab]+
      '</div>'+
    '</div>';
  var existing = document.getElementById('staff-requests-modal');
  if (existing) existing.remove();
  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e){ if (e.target === overlay) { window._srTab = null; overlay.remove(); } });
};

window._reviewProfileRequest = function(reqId, action) {
  var reqs = DB.getProfileChangeRequests ? DB.getProfileChangeRequests() : [];
  var req = reqs.find(function(r){ return r.id === reqId; });
  if (!req) return;
  if (action === 'Approved') {
    var data = DB.get();
    var users = data.users || [];
    var teacher = users.find(function(u){ return u.id === req.teacherId; });
    if (teacher) {
      var changes = req.changes || {};
      Object.keys(changes).forEach(function(k){ teacher[k] = changes[k]; });
      DB.commit();
    }
  }
  if (DB.updateProfileChangeRequest) {
    DB.updateProfileChangeRequest(reqId, { status: action, reviewedAt: new Date().toISOString(), reviewedBy: Session.current() ? Session.current().id : '' });
  }
  openStaffRequestsInbox();
};

window._reviewAttendanceCorrection = function(reqId, action) {
  var reqs = DB.getAttendanceCorrectionRequests ? DB.getAttendanceCorrectionRequests() : [];
  var req = reqs.find(function(r){ return r.id === reqId; });
  if (!req) return;
  if (action === 'Approved') {
    var data = DB.get();
    var attList = data.staffAttendance || [];
    var existing = attList.find(function(a){ return a.teacherId === req.teacherId && a.date === req.date; });
    if (existing) {
      existing.status = req.requestedStatus;
      existing.corrected = true;
    } else {
      attList.push({ id: 'att_cor_'+Date.now(), teacherId: req.teacherId, date: req.date, status: req.requestedStatus, corrected: true });
      data.staffAttendance = attList;
    }
    DB.commit();
  }
  if (DB.updateAttendanceCorrectionRequest) {
    DB.updateAttendanceCorrectionRequest(reqId, { status: action, reviewedAt: new Date().toISOString(), reviewedBy: Session.current() ? Session.current().id : '' });
  }
  openStaffRequestsInbox();
};

window._fulfillDocRequest = function(reqId) {
  var reqs = DB.getHRDocumentRequests ? DB.getHRDocumentRequests() : [];
  var req = reqs.find(function(r){ return r.id === reqId; });
  if (!req) return;
  var data = DB.get();
  var teacher = (data.users || []).find(function(u){ return u.id === req.teacherId; });
  if (!teacher) return;

  // Auto-generate the letter if generator available
  if (typeof generateHRLetter === 'function') {
    try { generateHRLetter(req.teacherId, req.docType); } catch(e) { /* non-fatal */ }
  } else {
    // Generic fulfillment record
    var letters = data.hrLetters || [];
    letters.push({
      id: 'hr_'+Date.now(),
      teacherId: req.teacherId,
      type: req.docType,
      issuedDate: new Date().toISOString().slice(0,10),
      issuedBy: Session.current() ? Session.current().id : '',
      purpose: req.purpose || '',
      createdAt: new Date().toISOString()
    });
    data.hrLetters = letters;
    DB.commit();
  }

  if (DB.updateHRDocumentRequest) {
    DB.updateHRDocumentRequest(reqId, { status: 'Fulfilled', fulfilledAt: new Date().toISOString(), fulfilledBy: Session.current() ? Session.current().id : '' });
  }
  openStaffRequestsInbox();
};

window._openResignationReview = function(reqId) {
  var reqs = DB.getResignationRecords ? DB.getResignationRecords() : [];
  var req = reqs.find(function(r){ return r.id === reqId; });
  if (!req) return;
  var data = DB.get();
  var teacher = (data.users || []).find(function(u){ return u.id === req.teacherId; });
  if (!teacher) return;

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'resign-review-modal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;padding:20px';
  overlay.innerHTML =
    '<div style="background:#fff;border-radius:16px;width:100%;max-width:520px;box-shadow:0 20px 60px rgba(0,0,0,0.25)">'+
      '<div style="padding:20px 24px;border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center">'+
        '<div style="font-size:16px;font-weight:800;color:#0F2050">Review Resignation — '+_escH(teacher.name)+'</div>'+
        '<button onclick="document.getElementById(\'resign-review-modal\').remove()" style="background:none;border:none;font-size:20px;color:#94a3b8;cursor:pointer">&times;</button>'+
      '</div>'+
      '<div style="padding:24px;display:flex;flex-direction:column;gap:14px">'+
        '<div style="background:#fef9ec;border:1px solid #fde68a;border-radius:10px;padding:14px">'+
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px">'+
            '<div><span style="color:#64748b">Submitted:</span> <strong>'+(req.submittedDate||'—')+'</strong></div>'+
            '<div><span style="color:#64748b">Last Working Day:</span> <strong>'+(req.lastWorkingDay||'—')+'</strong></div>'+
            '<div><span style="color:#64748b">Notice Period:</span> <strong>'+(req.noticePeriod||'—')+'</strong></div>'+
            '<div><span style="color:#64748b">Reason:</span> <strong>'+_escH(req.reason||'—')+'</strong></div>'+
          '</div>'+
          (req.resignationLetter ? '<div style="margin-top:10px;padding-top:10px;border-top:1px solid #fde68a;color:#374151;font-size:12px;white-space:pre-wrap">'+_escH(req.resignationLetter)+'</div>' : '')+
        '</div>'+
        '<div>'+
          '<label style="font-size:12px;font-weight:700;color:#374151;display:block;margin-bottom:4px">Confirm Last Working Date</label>'+
          '<input type="date" id="resign-lwd" value="'+(req.lastWorkingDay||'')+'" style="border:1px solid #d1d5db;border-radius:8px;padding:8px 12px;font-size:13px;width:100%">'+
        '</div>'+
        '<div>'+
          '<label style="font-size:12px;font-weight:700;color:#374151;display:block;margin-bottom:4px">HR Remarks (Optional)</label>'+
          '<textarea id="resign-remarks" rows="3" placeholder="Add internal remarks..." style="border:1px solid #d1d5db;border-radius:8px;padding:8px 12px;font-size:13px;width:100%;resize:vertical">'+_escH(req.hrRemarks||'')+'</textarea>'+
        '</div>'+
        '<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:4px">'+
          '<button class="btn btn-danger" onclick="_submitResignationReview(\''+reqId+'\',\'Rejected\')">Reject</button>'+
          '<button class="btn btn-primary" onclick="_submitResignationReview(\''+reqId+'\',\'Approved\')"><i class="fas fa-check"></i> Approve Resignation</button>'+
        '</div>'+
      '</div>'+
    '</div>';
  document.body.appendChild(overlay);
};

window._submitResignationReview = function(reqId, action) {
  var lwd = (document.getElementById('resign-lwd')||{}).value || '';
  var remarks = (document.getElementById('resign-remarks')||{}).value || '';
  var reqs = DB.getResignationRecords ? DB.getResignationRecords() : [];
  var req = reqs.find(function(r){ return r.id === reqId; });
  if (!req) return;

  if (DB.updateResignationRecord) {
    DB.updateResignationRecord(reqId, {
      status: action,
      lastWorkingDay: lwd || req.lastWorkingDay,
      hrRemarks: remarks,
      reviewedAt: new Date().toISOString(),
      reviewedBy: Session.current() ? Session.current().id : ''
    });
  }

  if (action === 'Approved') {
    var data = DB.get();
    var teacher = (data.users || []).find(function(u){ return u.id === req.teacherId; });
    if (teacher) {
      teacher.employmentStatus = 'Notice Period';
      teacher.lastWorkingDay = lwd || req.lastWorkingDay;
      DB.commit();
    }
  }

  var m = document.getElementById('resign-review-modal');
  if (m) m.remove();
  openStaffRequestsInbox();
};

// ==================== HOLIDAY MANAGEMENT ====================
// A holiday can span multiple days (e.g. "Diwali Vacation"). Rather than
// teach every date comparison in the app about ranges, a multi-day entry
// is stored as one individual-day record per day (sharing a rangeId) —
// each day still sorts/filters correctly everywhere holidays are already
// read by exact date — and the two management views below collapse same-
// rangeId records back into a single row with a combined date label.
function _holidayDateRange(fromDate, toDate) {
  var dates = [];
  var d = new Date(fromDate + 'T00:00:00');
  var end = new Date(toDate + 'T00:00:00');
  while (d <= end) {
    dates.push(d.toISOString().slice(0, 10));
    d.setDate(d.getDate() + 1);
  }
  return dates;
}
function _buildHolidayRangeRecords(name, fromDate, toDate, type) {
  var dates = _holidayDateRange(fromDate, toDate);
  if (dates.length <= 1) {
    return [{ id: 'hol_'+Date.now(), name: name, date: fromDate, type: type, optional: type === 'Optional' }];
  }
  var rangeId = 'holrange_' + Date.now();
  return dates.map(function(d, i) {
    return { id: 'hol_'+Date.now()+'_'+i, name: name, date: d, type: type, optional: type === 'Optional', rangeId: rangeId, rangeStart: fromDate, rangeEnd: toDate };
  });
}
function _groupHolidaysForDisplay(holidays) {
  var seen = {};
  var out = [];
  holidays.forEach(function(h) {
    if (h.rangeId) {
      if (seen[h.rangeId]) return;
      seen[h.rangeId] = true;
      out.push(Object.assign({}, h, {
        date: h.rangeStart || h.date,
        _endDate: h.rangeEnd || h.date,
        _dateLabel: (h.rangeStart === h.rangeEnd) ? formatDate(h.rangeStart) : (formatDate(h.rangeStart) + ' – ' + formatDate(h.rangeEnd))
      }));
    } else {
      out.push(Object.assign({}, h, { _endDate: h.date, _dateLabel: formatDate(h.date) }));
    }
  });
  return out;
}
function _deleteHolidayGroup(id) {
  var all = DB.getHolidays ? DB.getHolidays() : [];
  var target = all.find(function(h) { return h.id === id; });
  if (!target) return [];
  return target.rangeId ? all.filter(function(h) { return h.rangeId === target.rangeId; }) : [target];
}

window.openHolidayManagement = function() {
  var today = new Date().toISOString().slice(0, 10);
  var holidays = _groupHolidaysForDisplay(DB.getHolidays ? DB.getHolidays() : []);
  holidays = holidays.filter(function(h){ return (h._endDate||h.date||'') >= today; })
    .sort(function(a,b){ return (a.date||'').localeCompare(b.date||''); });

  var typeColors = { National: '#fee2e2:#991b1b', Festival: '#fef3c7:#92400e', School: '#e0e7ff:#3730a3', Optional: '#d1fae5:#065f46' };

  var rows = holidays.map(function(h) {
    var p = (typeColors[h.type] || '#f1f5f9:#475569').split(':');
    return '<tr style="border-bottom:1px solid #f1f5f9">'+
      '<td style="padding:10px 12px;font-weight:600;color:#0F2050">'+_escH(h.name)+'</td>'+
      '<td style="padding:10px 12px;color:#64748b">'+(h._dateLabel||'—')+'</td>'+
      '<td style="padding:10px 12px"><span style="background:'+p[0]+';color:'+p[1]+';padding:2px 9px;border-radius:6px;font-size:11px;font-weight:700">'+_escH(h.type||'School')+'</span></td>'+
      '<td style="padding:10px 12px;text-align:center"><span style="color:'+(h.optional?'#f59e0b':'#10b981')+';font-weight:700;font-size:12px">'+(h.optional?'Optional':'Mandatory')+'</span></td>'+
      '<td style="padding:10px 12px;text-align:right"><button class="btn btn-sm btn-danger" onclick="_deleteHoliday(\''+h.id+'\')"><i class="fas fa-trash"></i></button></td>'+
    '</tr>';
  }).join('') || '<tr><td colspan="5" style="padding:32px;text-align:center;color:#94a3b8">No upcoming holidays</td></tr>';

  var overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'holiday-mgmt-modal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:40px 20px;overflow-y:auto';
  overlay.innerHTML =
    '<div style="background:#fff;border-radius:16px;width:100%;max-width:760px;box-shadow:0 20px 60px rgba(0,0,0,0.2)">'+
      '<div style="padding:20px 24px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between">'+
        '<div style="font-size:18px;font-weight:800;color:#0F2050"><i class="fas fa-calendar-alt" style="color:#6366f1;margin-right:8px"></i>Holiday Calendar Management</div>'+
        '<button onclick="document.getElementById(\'holiday-mgmt-modal\').remove()" style="background:none;border:none;font-size:20px;color:#94a3b8;cursor:pointer">&times;</button>'+
      '</div>'+
      '<div style="padding:20px 24px;border-bottom:1px solid #e2e8f0;background:#f8fafc;border-radius:0">'+
        '<div style="font-size:13px;font-weight:700;color:#374151;margin-bottom:12px">Add New Holiday</div>'+
        '<div style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr auto;gap:10px;align-items:end">'+
          '<div><label style="font-size:11px;font-weight:700;color:#64748b;display:block;margin-bottom:4px">Holiday Name</label><input id="hol-name" type="text" placeholder="e.g. Independence Day" style="border:1px solid #d1d5db;border-radius:8px;padding:8px 12px;font-size:13px;width:100%"></div>'+
          '<div><label style="font-size:11px;font-weight:700;color:#64748b;display:block;margin-bottom:4px">From Date</label><input id="hol-from-date" type="date" style="border:1px solid #d1d5db;border-radius:8px;padding:8px 12px;font-size:13px;width:100%"></div>'+
          '<div><label style="font-size:11px;font-weight:700;color:#64748b;display:block;margin-bottom:4px">To Date</label><input id="hol-to-date" type="date" style="border:1px solid #d1d5db;border-radius:8px;padding:8px 12px;font-size:13px;width:100%"></div>'+
          '<div><label style="font-size:11px;font-weight:700;color:#64748b;display:block;margin-bottom:4px">Type</label><select id="hol-type" style="border:1px solid #d1d5db;border-radius:8px;padding:8px 12px;font-size:13px;width:100%"><option>National</option><option>Festival</option><option>School</option><option>Optional</option></select></div>'+
          '<button class="btn btn-primary" onclick="_addHoliday()" style="white-space:nowrap">+ Add</button>'+
        '</div>'+
        '<div style="font-size:11px;color:#94a3b8;margin-top:8px">For a single-day holiday, set From Date and To Date to the same day.</div>'+
      '</div>'+
      '<div style="padding:20px 24px;overflow-x:auto">'+
        '<table style="width:100%;border-collapse:collapse;font-size:13px">'+
          '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
            '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Holiday</th>'+
            '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Date</th>'+
            '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Type</th>'+
            '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Category</th>'+
            '<th style="padding:10px 12px"></th>'+
          '</tr></thead>'+
          '<tbody>'+rows+'</tbody>'+
        '</table>'+
      '</div>'+
    '</div>';
  var existing = document.getElementById('holiday-mgmt-modal');
  if (existing) existing.remove();
  document.body.appendChild(overlay);
  overlay.addEventListener('click', function(e){ if (e.target === overlay) overlay.remove(); });
};

window._addHoliday = function() {
  var name = (document.getElementById('hol-name')||{}).value || '';
  var fromDate = (document.getElementById('hol-from-date')||{}).value || '';
  var toDate = (document.getElementById('hol-to-date')||{}).value || '';
  var type = (document.getElementById('hol-type')||{}).value || 'School';
  if (!name || !fromDate || !toDate) { alert('Please enter holiday name, from date and to date.'); return; }
  if (toDate < fromDate) { alert('To Date cannot be before From Date.'); return; }
  if (DB.addHolidaysBulk) DB.addHolidaysBulk(_buildHolidayRangeRecords(name, fromDate, toDate, type));
  openHolidayManagement();
};

window._deleteHoliday = function(id) {
  var toDelete = _deleteHolidayGroup(id);
  if (!toDelete.length) return;
  var msg = toDelete.length > 1 ? 'Delete this holiday? It spans ' + toDelete.length + ' days.' : 'Delete this holiday?';
  if (!confirm(msg)) return;
  if (DB.deleteHolidaysBulk) DB.deleteHolidaysBulk(toDelete.map(function(h) { return h.id; }));
  openHolidayManagement();
};

// ==================== HOLIDAYS TAB (nav page — superadmin/subadmin/accounting/admission) ====================
function renderHolidays() {
  var user = Session.current();
  if (!user) { renderLogin(); return; }
  var canManage = user.role !== 'parent';
  var today = new Date().toISOString().slice(0, 10);
  var grouped = _groupHolidaysForDisplay(DB.getHolidays ? DB.getHolidays() : []);
  var upcoming = grouped.filter(function(h) { return (h._endDate||h.date||'') >= today; });
  var past = grouped.filter(function(h) { return (h._endDate||h.date||'') < today; }).sort(function(a,b) { return (b.date||'').localeCompare(a.date||''); });
  var typeColors = { National: '#fee2e2:#991b1b', Festival: '#fef3c7:#92400e', School: '#e0e7ff:#3730a3', Optional: '#d1fae5:#065f46' };

  function rowHtml(h) {
    var p = (typeColors[h.type] || '#f1f5f9:#475569').split(':');
    return '<tr style="border-bottom:1px solid #f1f5f9">'+
      '<td style="padding:10px 12px;font-weight:600;color:#0F2050">'+_escH(h.name)+'</td>'+
      '<td style="padding:10px 12px;color:#64748b">'+(h._dateLabel||formatDate(h.date))+'</td>'+
      '<td style="padding:10px 12px"><span style="background:'+p[0]+';color:'+p[1]+';padding:2px 9px;border-radius:6px;font-size:11px;font-weight:700">'+_escH(h.type||'School')+'</span></td>'+
      '<td style="padding:10px 12px;text-align:center"><span style="color:'+(h.optional?'#f59e0b':'#10b981')+';font-weight:700;font-size:12px">'+(h.optional?'Optional':'Mandatory')+'</span></td>'+
      (canManage ? '<td style="padding:10px 12px;text-align:right"><button class="btn btn-sm btn-danger" onclick="_deleteHolidayTab(\''+h.id+'\')" title="Delete"><i class="fas fa-trash"></i></button></td>' : '')+
    '</tr>';
  }

  var colspan = canManage ? 5 : 4;
  var upcomingRows = upcoming.length ? upcoming.map(rowHtml).join('') : '<tr><td colspan="'+colspan+'" style="padding:24px;text-align:center;color:#94a3b8">No upcoming holidays</td></tr>';
  var pastRows = past.length ? past.map(rowHtml).join('') : '<tr><td colspan="'+colspan+'" style="padding:24px;text-align:center;color:#94a3b8">No past holidays this year</td></tr>';

  var addForm = !canManage ? '' :
    '<div class="card" style="margin-bottom:20px">'+
      '<div class="card-title" style="margin-bottom:14px"><i class="fas fa-plus-circle" style="color:#6366f1"></i> Add Holiday</div>'+
      '<div style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr auto;gap:10px;align-items:end">'+
        '<div><label style="font-size:11px;font-weight:700;color:#64748b;display:block;margin-bottom:4px">Holiday Name</label><input id="hol-tab-name" type="text" placeholder="e.g. Independence Day" style="border:1px solid #d1d5db;border-radius:8px;padding:8px 12px;font-size:13px;width:100%;box-sizing:border-box"></div>'+
        '<div><label style="font-size:11px;font-weight:700;color:#64748b;display:block;margin-bottom:4px">From Date</label><input id="hol-tab-from-date" type="date" style="border:1px solid #d1d5db;border-radius:8px;padding:8px 12px;font-size:13px;width:100%;box-sizing:border-box"></div>'+
        '<div><label style="font-size:11px;font-weight:700;color:#64748b;display:block;margin-bottom:4px">To Date</label><input id="hol-tab-to-date" type="date" style="border:1px solid #d1d5db;border-radius:8px;padding:8px 12px;font-size:13px;width:100%;box-sizing:border-box"></div>'+
        '<div><label style="font-size:11px;font-weight:700;color:#64748b;display:block;margin-bottom:4px">Type</label><select id="hol-tab-type" style="border:1px solid #d1d5db;border-radius:8px;padding:8px 12px;font-size:13px;width:100%;box-sizing:border-box"><option>National</option><option>Festival</option><option>School</option><option>Optional</option></select></div>'+
        '<button class="btn btn-primary" onclick="_addHolidayTab()" style="white-space:nowrap">+ Add</button>'+
      '</div>'+
      '<div style="font-size:11px;color:#94a3b8;margin-top:8px">For a single-day holiday, set From Date and To Date to the same day.</div>'+
    '</div>';

  var content =
    addForm+
    '<div class="card" style="margin-bottom:20px">'+
      '<div class="card-title" style="margin-bottom:14px"><i class="fas fa-calendar-alt" style="color:#1AA6CA"></i> Upcoming Holidays</div>'+
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">'+
        '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Holiday</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Date</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Type</th>'+
          '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Category</th>'+
          (canManage ? '<th style="padding:10px 12px"></th>' : '')+
        '</tr></thead><tbody>'+upcomingRows+'</tbody>'+
      '</table></div>'+
    '</div>'+
    '<div class="card">'+
      '<div class="card-title" style="color:#6B7A9D;margin-bottom:14px"><i class="fas fa-history"></i> Past Holidays</div>'+
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">'+
        '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Holiday</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Date</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Type</th>'+
          '<th style="text-align:center;padding:10px 12px;color:#64748b;font-weight:700">Category</th>'+
          (canManage ? '<th style="padding:10px 12px"></th>' : '')+
        '</tr></thead><tbody>'+pastRows+'</tbody>'+
      '</table></div>'+
    '</div>';

  renderLayout('holidays', content, 'Holiday Calendar', 'School Calendar');
}

window._addHolidayTab = function() {
  var name = (document.getElementById('hol-tab-name')||{}).value || '';
  var fromDate = (document.getElementById('hol-tab-from-date')||{}).value || '';
  var toDate = (document.getElementById('hol-tab-to-date')||{}).value || '';
  var type = (document.getElementById('hol-tab-type')||{}).value || 'School';
  if (!name || !fromDate || !toDate) { showToast('Please enter holiday name, from date and to date', 'error'); return; }
  if (toDate < fromDate) { showToast('To Date cannot be before From Date', 'error'); return; }
  if (DB.addHolidaysBulk) DB.addHolidaysBulk(_buildHolidayRangeRecords(name, fromDate, toDate, type));
  showToast('Holiday added', 'success');
  renderHolidays();
};

window._deleteHolidayTab = function(id) {
  var toDelete = _deleteHolidayGroup(id);
  if (!toDelete.length) return;
  var msg = toDelete.length > 1 ? 'Delete this holiday? It spans ' + toDelete.length + ' days.' : 'Delete this holiday?';
  confirmDialog(msg, function() {
    if (DB.deleteHolidaysBulk) DB.deleteHolidaysBulk(toDelete.map(function(h) { return h.id; }));
    showToast('Holiday deleted', 'success');
    renderHolidays();
  });
};

registerRoute('holidays', renderHolidays);

// ==================== QUICK ACTIONS — update to include Requests tile ====================
window._tchQuickActionsUpdated = true; // marker so we know this version is loaded

// ============================================================
// SUBADMIN — HOMEWORK / ASSIGNMENTS MANAGER
// ============================================================
function renderTeacherHomework() {
  var user = Session.current();
  if (!user || user.role !== 'subadmin') { renderLogin(); return; }
  var classId = user.assignedClass;
  var data = DB.get();
  var cls = DB.getClass(classId);
  var subjects = (cls && cls.subjects) ? cls.subjects : ['General'];
  var assignments = DB.getAssignments(classId);
  var today = new Date().toISOString().split('T')[0];

  var editId = window._hwEditId || null;
  var editItem = editId ? assignments.find(function(a){return a.id===editId;}) : null;

  var statusColor = { 'Pending':'#f59e0b', 'Submitted':'#10b981', 'Overdue':'#ef4444' };

  var rows = assignments.length === 0
    ? '<tr><td colspan="6" style="text-align:center;padding:32px;color:#94a3b8">No assignments yet. Add one below.</td></tr>'
    : assignments.map(function(a) {
        var sc = statusColor[a.status] || '#94a3b8';
        return '<tr style="border-bottom:1px solid #f1f5f9">'+
          '<td style="padding:10px 12px;font-weight:700;color:#0F2050">'+_escH(a.title)+'</td>'+
          '<td style="padding:10px 12px;color:#475569">'+_escH(a.subject)+'</td>'+
          '<td style="padding:10px 12px;color:#64748b">'+_escH(a.type||'Homework')+'</td>'+
          '<td style="padding:10px 12px;color:#64748b">'+(a.dueDate||'—')+'</td>'+
          '<td style="padding:10px 12px"><span style="background:'+sc+'22;color:'+sc+';padding:2px 9px;border-radius:6px;font-size:11px;font-weight:700">'+_escH(a.status||'Pending')+'</span></td>'+
          '<td style="padding:10px 12px">'+
            '<button class="btn btn-sm btn-primary" onclick="window._hwEditId=\''+a.id+'\';renderTeacherHomework()"><i class="fas fa-edit"></i></button> '+
            '<button class="btn btn-sm btn-danger" onclick="_deleteHomework(\''+a.id+'\')"><i class="fas fa-trash"></i></button>'+
          '</td>'+
        '</tr>';
      }).join('');

  var form = '<div style="background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06);margin-bottom:20px">'+
    '<div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">'+
      '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:8px 16px;display:flex;align-items:center;gap:8px">'+
        '<i class="fas fa-chalkboard-teacher" style="color:#1e40af;font-size:14px"></i>'+
        '<span style="font-size:13px;font-weight:700;color:#1e40af">Class: '+(cls?_escH(cls.name):'My Class')+'</span>'+
      '</div>'+
      '<h3 style="margin:0;font-size:15px;font-weight:800;color:#0F2050"><i class="fas fa-'+(editItem?'edit':'plus')+'" style="color:#C4893A;margin-right:8px"></i>'+(editItem?'Edit Assignment':'New Assignment')+'</h3>'+
    '</div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px">'+
      '<div style="grid-column:1/3"><label class="form-label">Assignment Title *</label><input id="hw-title" class="form-control" type="text" value="'+_escH(editItem?editItem.title:'')+'" placeholder="e.g. Chapter 3 Questions, Math Worksheet"/></div>'+
      '<div><label class="form-label">Due Date *</label><input id="hw-due" class="form-control" type="date" value="'+(editItem?editItem.dueDate:today)+'"/></div>'+
      '<div><label class="form-label">Subject *</label><select id="hw-subject" class="form-control">'+subjects.map(function(s){return '<option value="'+s+'"'+((editItem&&editItem.subject===s)?' selected':'')+'>'+s+'</option>';}).join('')+'</select></div>'+
      '<div><label class="form-label">Type</label><select id="hw-type" class="form-control">'+['Homework','Project','Classwork','Test Prep','Reading','Practice'].map(function(t){return '<option value="'+t+'"'+((editItem&&editItem.type===t)?' selected':'')+'>'+t+'</option>';}).join('')+'</select></div>'+
      '<div><label class="form-label">Status</label><select id="hw-status" class="form-control">'+['Pending','Submitted','Overdue'].map(function(s){return '<option value="'+s+'"'+((editItem&&editItem.status===s)?' selected':'')+'>'+s+'</option>';}).join('')+'</select></div>'+
      '<div style="grid-column:1/-1"><label class="form-label">Instructions / Description</label><textarea id="hw-desc" class="form-control" rows="3" placeholder="Provide details, page numbers, or any special instructions for parents and students...">'+(_escH(editItem?editItem.description:'')||'')+'</textarea></div>'+
    '</div>'+
    '<div style="display:flex;gap:8px;margin-top:16px;padding-top:14px;border-top:1px solid #f1f5f9">'+
      '<button class="btn btn-primary" onclick="_saveHomework(\''+_escH(editId||'')+'\')"><i class="fas fa-save" style="margin-right:6px"></i>'+(editItem?'Update Assignment':'Save Assignment')+'</button>'+
      (editItem?'<button class="btn btn-secondary" onclick="window._hwEditId=null;renderTeacherHomework()"><i class="fas fa-times" style="margin-right:6px"></i>Cancel</button>':'')+
    '</div>'+
  '</div>';

  var content = form+
    '<div style="background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06)">'+
      '<h3 style="margin:0 0 16px;font-size:15px;font-weight:800;color:#0F2050"><i class="fas fa-list" style="color:#C4893A;margin-right:8px"></i>Assignments — '+(cls?_escH(cls.name):'My Class')+' ('+assignments.length+')</h3>'+
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">'+
        '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Title</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Subject</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Type</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Due Date</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Status</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Actions</th>'+
        '</tr></thead>'+
        '<tbody>'+rows+'</tbody>'+
      '</table></div>'+
    '</div>';

  renderLayout('teacher-homework', content, 'Homework / Assignments', cls ? cls.name : 'My Class');
}

window._saveHomework = function(editId) {
  var title = (document.getElementById('hw-title').value||'').trim();
  var subject = document.getElementById('hw-subject').value;
  var type = document.getElementById('hw-type').value;
  var dueDate = document.getElementById('hw-due').value;
  var status = document.getElementById('hw-status').value;
  var description = (document.getElementById('hw-desc').value||'').trim();
  if (!title) { showToast('Title is required', 'error'); return; }
  if (!dueDate) { showToast('Due date is required', 'error'); return; }
  var user = Session.current();
  var classId = user.assignedClass;
  if (editId) {
    DB.updateAssignment(editId, { title: title, subject: subject, type: type, dueDate: dueDate, status: status, description: description });
    showToast('Assignment updated!', 'success');
  } else {
    DB.addAssignment({ id: DB.genId('asgn'), classId: classId, title: title, subject: subject, type: type, dueDate: dueDate, status: status, description: description, createdAt: new Date().toISOString().split('T')[0] });
    showToast('Assignment added!', 'success');
  }
  window._hwEditId = null;
  renderTeacherHomework();
};

window._deleteHomework = function(id) {
  confirmDialog('Delete this assignment?', function() {
    DB.deleteAssignment(id);
    showToast('Assignment deleted', 'success');
    renderTeacherHomework();
  });
};

// ============================================================
// SUBADMIN — STUDENT ACHIEVEMENTS MANAGER
// ============================================================
function renderTeacherAchievements() {
  var user = Session.current();
  if (!user || user.role !== 'subadmin') { renderLogin(); return; }
  var classId = user.assignedClass;
  var students = DB.getStudents(classId);
  var cls = DB.getClass(classId);
  var achievements = DB.getAchievements(null).filter(function(a) {
    return students.some(function(s){return s.id===a.studentId;});
  });
  var today = new Date().toISOString().split('T')[0];
  var editId = window._achEditId || null;
  var editItem = editId ? achievements.find(function(a){return a.id===editId;}) : null;

  var catColor = { Academic:'#1e40af', Sports:'#065f46', Cultural:'#7e22ce', Behaviour:'#92400e' };

  var rows = achievements.length === 0
    ? '<tr><td colspan="5" style="text-align:center;padding:32px;color:#94a3b8">No achievements recorded yet.</td></tr>'
    : achievements.map(function(a) {
        var stu = DB.getStudent(a.studentId);
        var cc = catColor[a.category] || '#475569';
        return '<tr style="border-bottom:1px solid #f1f5f9">'+
          '<td style="padding:10px 12px;font-weight:700;color:#0F2050">'+_escH(a.title)+'</td>'+
          '<td style="padding:10px 12px;color:#475569">'+_escH(stu?stu.name:'—')+'</td>'+
          '<td style="padding:10px 12px"><span style="background:'+cc+'22;color:'+cc+';padding:2px 9px;border-radius:6px;font-size:11px;font-weight:700">'+_escH(a.category||'—')+'</span></td>'+
          '<td style="padding:10px 12px;color:#64748b">'+(a.date||'—')+'</td>'+
          '<td style="padding:10px 12px">'+
            '<button class="btn btn-sm btn-primary" onclick="window._achEditId=\''+a.id+'\';renderTeacherAchievements()"><i class="fas fa-edit"></i></button> '+
            '<button class="btn btn-sm btn-danger" onclick="_deleteAchievement(\''+a.id+'\')"><i class="fas fa-trash"></i></button>'+
          '</td>'+
        '</tr>';
      }).join('');

  var stuOpts = '<option value="">Select Student</option>'+students.map(function(s){return '<option value="'+s.id+'"'+((editItem&&editItem.studentId===s.id)?' selected':'')+'>'+_escH(s.name)+'</option>';}).join('');

  var form = '<div style="background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06);margin-bottom:20px">'+
    '<h3 style="margin:0 0 16px;font-size:15px;font-weight:800;color:#0F2050"><i class="fas fa-'+(editItem?'edit':'plus')+'" style="color:#C4893A;margin-right:8px"></i>'+(editItem?'Edit Achievement':'Add Achievement')+'</h3>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">'+
      '<div><label class="form-label">Student *</label><select id="ach-student" class="form-control">'+stuOpts+'</select></div>'+
      '<div><label class="form-label">Category *</label><select id="ach-cat" class="form-control">'+['Academic','Sports','Cultural','Behaviour'].map(function(c){return '<option value="'+c+'"'+((editItem&&editItem.category===c)?' selected':'')+'>'+c+'</option>';}).join('')+'</select></div>'+
      '<div><label class="form-label">Title *</label><input id="ach-title" class="form-control" type="text" value="'+_escH(editItem?editItem.title:'')+'" placeholder="Achievement title"/></div>'+
      '<div><label class="form-label">Date *</label><input id="ach-date" class="form-control" type="date" value="'+(editItem?editItem.date:today)+'"/></div>'+
      '<div style="grid-column:1/-1"><label class="form-label">Description</label><textarea id="ach-desc" class="form-control" rows="2" placeholder="Details about the achievement...">'+(_escH(editItem?editItem.description:'')||'')+'</textarea></div>'+
    '</div>'+
    '<div style="display:flex;gap:8px;margin-top:14px">'+
      '<button class="btn btn-primary" onclick="_saveAchievement(\''+_escH(editId||'')+'\')"><i class="fas fa-save"></i> '+(editItem?'Update':'Add Achievement')+'</button>'+
      (editItem?'<button class="btn btn-secondary" onclick="window._achEditId=null;renderTeacherAchievements()">Cancel</button>':'')+
    '</div>'+
  '</div>';

  var content = form+
    '<div style="background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06)">'+
      '<h3 style="margin:0 0 16px;font-size:15px;font-weight:800;color:#0F2050"><i class="fas fa-trophy" style="color:#C4893A;margin-right:8px"></i>Achievements — '+(cls?_escH(cls.name):'My Class')+' ('+achievements.length+')</h3>'+
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">'+
        '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Title</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Student</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Category</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Date</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Actions</th>'+
        '</tr></thead>'+
        '<tbody>'+rows+'</tbody>'+
      '</table></div>'+
    '</div>';

  renderLayout('teacher-achievements', content, 'Student Achievements', cls ? cls.name : 'My Class');
}

window._saveAchievement = function(editId) {
  var studentId = document.getElementById('ach-student').value;
  var category = document.getElementById('ach-cat').value;
  var title = (document.getElementById('ach-title').value||'').trim();
  var date = document.getElementById('ach-date').value;
  var description = (document.getElementById('ach-desc').value||'').trim();
  if (!studentId) { showToast('Please select a student', 'error'); return; }
  if (!title) { showToast('Title is required', 'error'); return; }
  if (!date) { showToast('Date is required', 'error'); return; }
  var iconMap = { Academic:'fa-trophy', Sports:'fa-medal', Cultural:'fa-star', Behaviour:'fa-heart' };
  if (editId) {
    DB.updateAchievement(editId, { studentId: studentId, category: category, title: title, date: date, description: description, icon: iconMap[category]||'fa-award' });
    showToast('Achievement updated!', 'success');
  } else {
    DB.addAchievement({ id: DB.genId('ach'), studentId: studentId, category: category, title: title, date: date, description: description, icon: iconMap[category]||'fa-award' });
    showToast('Achievement added!', 'success');
  }
  window._achEditId = null;
  renderTeacherAchievements();
};

window._deleteAchievement = function(id) {
  confirmDialog('Delete this achievement?', function() {
    DB.deleteAchievement(id);
    showToast('Deleted', 'success');
    renderTeacherAchievements();
  });
};

// ============================================================
// SUBADMIN — HEALTH RECORDS MANAGER
// ============================================================
function renderTeacherHealth() {
  var user = Session.current();
  if (!user || user.role !== 'subadmin') { renderLogin(); return; }
  var classId = user.assignedClass;
  var students = DB.getStudents(classId);
  var cls = DB.getClass(classId);
  var today = new Date().toISOString().split('T')[0];

  var filterStu = window._healthFilter || '';
  var allRecords = [];
  students.forEach(function(s) {
    DB.getHealthRecords(s.id).forEach(function(r) { allRecords.push(Object.assign({}, r, { _stuName: s.name })); });
  });
  var records = filterStu ? allRecords.filter(function(r){return r.studentId===filterStu;}) : allRecords;
  records.sort(function(a,b){return (b.date||b.recordedOn||'').localeCompare(a.date||a.recordedOn||'');});

  var editId = window._healthEditId || null;
  var editItem = editId ? allRecords.find(function(r){return r.id===editId;}) : null;

  var typeColor = { Vaccination:'#1e40af', Allergy:'#991b1b', 'Medical Note':'#065f46', Incident:'#92400e' };

  var rows = records.length === 0
    ? '<tr><td colspan="6" style="text-align:center;padding:32px;color:#94a3b8">No health records found.</td></tr>'
    : records.map(function(r) {
        var tc = typeColor[r.type] || '#475569';
        var dateDisplay = r.date || r.recordedOn || '—';
        var detail = r.vaccine || r.name || r.title || (r.details ? r.details.slice(0,40) : '—');
        return '<tr style="border-bottom:1px solid #f1f5f9">'+
          '<td style="padding:10px 12px;font-weight:600;color:#0F2050">'+_escH(r._stuName||'—')+'</td>'+
          '<td style="padding:10px 12px"><span style="background:'+tc+'22;color:'+tc+';padding:2px 9px;border-radius:6px;font-size:11px;font-weight:700">'+_escH(r.type||'—')+'</span></td>'+
          '<td style="padding:10px 12px;color:#475569">'+_escH(detail)+'</td>'+
          '<td style="padding:10px 12px;color:#64748b">'+dateDisplay+'</td>'+
          '<td style="padding:10px 12px;color:#64748b">'+_escH(r.notes||r.details||'—').slice(0,50)+'</td>'+
          '<td style="padding:10px 12px">'+
            '<button class="btn btn-sm btn-primary" onclick="window._healthEditId=\''+r.id+'\';renderTeacherHealth()"><i class="fas fa-edit"></i></button> '+
            '<button class="btn btn-sm btn-danger" onclick="_deleteHealthRecord(\''+r.id+'\')"><i class="fas fa-trash"></i></button>'+
          '</td>'+
        '</tr>';
      }).join('');

  var stuOpts = '<option value="">All Students</option>'+students.map(function(s){return '<option value="'+s.id+'"'+(filterStu===s.id?' selected':'')+'>'+_escH(s.name)+'</option>';}).join('');
  var stuFormOpts = '<option value="">Select Student</option>'+students.map(function(s){return '<option value="'+s.id+'"'+((editItem&&editItem.studentId===s.id)?' selected':'')+'>'+_escH(s.name)+'</option>';}).join('');

  var form = '<div style="background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06);margin-bottom:20px">'+
    '<h3 style="margin:0 0 16px;font-size:15px;font-weight:800;color:#0F2050"><i class="fas fa-'+(editItem?'edit':'plus')+'" style="color:#ef4444;margin-right:8px"></i>'+(editItem?'Edit Health Record':'Add Health Record')+'</h3>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">'+
      '<div><label class="form-label">Student *</label><select id="hr-student" class="form-control">'+stuFormOpts+'</select></div>'+
      '<div><label class="form-label">Type *</label><select id="hr-type" class="form-control">'+['Vaccination','Allergy','Medical Note','Incident'].map(function(t){return '<option value="'+t+'"'+((editItem&&editItem.type===t)?' selected':'')+'>'+t+'</option>';}).join('')+'</select></div>'+
      '<div><label class="form-label">Title / Name / Vaccine</label><input id="hr-title" class="form-control" type="text" value="'+_escH(editItem?(editItem.vaccine||editItem.name||editItem.title||''):'')+'" placeholder="e.g. MMR Booster, Peanuts, Asthma"/></div>'+
      '<div><label class="form-label">Date</label><input id="hr-date" class="form-control" type="date" value="'+(editItem?(editItem.date||editItem.recordedOn||''):today)+'"/></div>'+
      '<div><label class="form-label">Next Due Date <span style="font-size:11px;color:#94a3b8">(for vaccinations)</span></label><input id="hr-due" class="form-control" type="date" value="'+(editItem?(editItem.dueDate||''):'')+'" /></div>'+
      '<div><label class="form-label">Severity <span style="font-size:11px;color:#94a3b8">(for allergies)</span></label><select id="hr-severity" class="form-control"><option value="">—</option>'+['Low','Medium','High'].map(function(s){return '<option value="'+s+'"'+((editItem&&editItem.severity===s)?' selected':'')+'>'+s+'</option>';}).join('')+'</select></div>'+
      '<div style="grid-column:1/-1"><label class="form-label">Notes / Details</label><textarea id="hr-notes" class="form-control" rows="2" placeholder="Additional details...">'+(_escH(editItem?(editItem.notes||editItem.details||''):'')||'')+'</textarea></div>'+
    '</div>'+
    '<div style="display:flex;gap:8px;margin-top:14px">'+
      '<button class="btn btn-primary" onclick="_saveHealthRecord(\''+_escH(editId||'')+'\')"><i class="fas fa-save"></i> '+(editItem?'Update':'Add Record')+'</button>'+
      (editItem?'<button class="btn btn-secondary" onclick="window._healthEditId=null;renderTeacherHealth()">Cancel</button>':'')+
    '</div>'+
  '</div>';

  var content = form+
    '<div style="background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06)">'+
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;flex-wrap:wrap;gap:10px">'+
        '<h3 style="margin:0;font-size:15px;font-weight:800;color:#0F2050"><i class="fas fa-heartbeat" style="color:#ef4444;margin-right:8px"></i>Health Records — '+(cls?_escH(cls.name):'My Class')+' ('+records.length+')</h3>'+
        '<select class="form-control" style="max-width:180px" onchange="window._healthFilter=this.value;renderTeacherHealth()">'+stuOpts+'</select>'+
      '</div>'+
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">'+
        '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Student</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Type</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Detail</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Date</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Notes</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Actions</th>'+
        '</tr></thead>'+
        '<tbody>'+rows+'</tbody>'+
      '</table></div>'+
    '</div>';

  renderLayout('teacher-health', content, 'Health Records', cls ? cls.name : 'My Class');
}

window._saveHealthRecord = function(editId) {
  var studentId = document.getElementById('hr-student').value;
  var type = document.getElementById('hr-type').value;
  var title = (document.getElementById('hr-title').value||'').trim();
  var date = document.getElementById('hr-date').value;
  var dueDate = document.getElementById('hr-due').value;
  var severity = document.getElementById('hr-severity').value;
  var notes = (document.getElementById('hr-notes').value||'').trim();
  if (!studentId) { showToast('Please select a student', 'error'); return; }
  var record = { studentId: studentId, type: type, date: date, dueDate: dueDate || null, notes: notes };
  if (type === 'Vaccination') { record.vaccine = title; record.status = dueDate ? 'Completed' : 'Due Soon'; }
  else if (type === 'Allergy') { record.name = title; record.severity = severity; }
  else if (type === 'Medical Note') { record.title = title; record.details = notes; record.recordedOn = date; }
  else { record.title = title; record.details = notes; record.recordedOn = date; }
  if (editId) {
    DB.updateHealthRecord(editId, record);
    showToast('Record updated!', 'success');
  } else {
    record.id = DB.genId('hr');
    DB.addHealthRecord(record);
    showToast('Record added!', 'success');
  }
  window._healthEditId = null;
  renderTeacherHealth();
};

window._deleteHealthRecord = function(id) {
  confirmDialog('Delete this health record?', function() {
    DB.deleteHealthRecord(id);
    showToast('Deleted', 'success');
    renderTeacherHealth();
  });
};

// ============================================================
// SUBADMIN — CONDUCT RECORDS MANAGER
// ============================================================
function renderTeacherConduct() {
  var user = Session.current();
  if (!user || user.role !== 'subadmin') { renderLogin(); return; }
  var classId = user.assignedClass;
  var students = DB.getStudents(classId);
  var cls = DB.getClass(classId);
  var today = new Date().toISOString().split('T')[0];

  var filterStu = window._conductFilter || '';
  var allRecords = [];
  students.forEach(function(s) {
    DB.getConductRecords(s.id).forEach(function(r) { allRecords.push(Object.assign({}, r, { _stuName: s.name })); });
  });
  var records = filterStu ? allRecords.filter(function(r){return r.studentId===filterStu;}) : allRecords;
  records.sort(function(a,b){return (b.date||'').localeCompare(a.date||'');});

  var editId = window._conductEditId || null;
  var editItem = editId ? allRecords.find(function(r){return r.id===editId;}) : null;

  var typeColor = { Positive:'#065f46', Negative:'#991b1b', Neutral:'#1e40af' };

  var rows = records.length === 0
    ? '<tr><td colspan="6" style="text-align:center;padding:32px;color:#94a3b8">No conduct records found.</td></tr>'
    : records.map(function(r) {
        var tc = typeColor[r.type] || '#475569';
        return '<tr style="border-bottom:1px solid #f1f5f9">'+
          '<td style="padding:10px 12px;font-weight:600;color:#0F2050">'+_escH(r._stuName||'—')+'</td>'+
          '<td style="padding:10px 12px"><span style="background:'+tc+'22;color:'+tc+';padding:2px 9px;border-radius:6px;font-size:11px;font-weight:700">'+_escH(r.type||'—')+'</span></td>'+
          '<td style="padding:10px 12px;color:#475569">'+_escH(r.category||'—')+'</td>'+
          '<td style="padding:10px 12px;color:#64748b">'+(r.date||'—')+'</td>'+
          '<td style="padding:10px 12px;color:#64748b;font-size:12px">'+_escH((r.description||'').slice(0,60))+'</td>'+
          '<td style="padding:10px 12px">'+
            '<button class="btn btn-sm btn-primary" onclick="window._conductEditId=\''+r.id+'\';renderTeacherConduct()"><i class="fas fa-edit"></i></button> '+
            '<button class="btn btn-sm btn-danger" onclick="_deleteConductRecord(\''+r.id+'\')"><i class="fas fa-trash"></i></button>'+
          '</td>'+
        '</tr>';
      }).join('');

  var stuOpts = '<option value="">All Students</option>'+students.map(function(s){return '<option value="'+s.id+'"'+(filterStu===s.id?' selected':'')+'>'+_escH(s.name)+'</option>';}).join('');
  var stuFormOpts = '<option value="">Select Student</option>'+students.map(function(s){return '<option value="'+s.id+'"'+((editItem&&editItem.studentId===s.id)?' selected':'')+'>'+_escH(s.name)+'</option>';}).join('');

  var form = '<div style="background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06);margin-bottom:20px">'+
    '<h3 style="margin:0 0 16px;font-size:15px;font-weight:800;color:#0F2050"><i class="fas fa-'+(editItem?'edit':'plus')+'" style="color:#C4893A;margin-right:8px"></i>'+(editItem?'Edit Conduct Record':'Add Conduct Record')+'</h3>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">'+
      '<div><label class="form-label">Student *</label><select id="con-student" class="form-control">'+stuFormOpts+'</select></div>'+
      '<div><label class="form-label">Type *</label><select id="con-type" class="form-control">'+['Positive','Negative','Neutral'].map(function(t){return '<option value="'+t+'"'+((editItem&&editItem.type===t)?' selected':'')+'>'+t+'</option>';}).join('')+'</select></div>'+
      '<div><label class="form-label">Category *</label><select id="con-cat" class="form-control">'+['Discipline','Academic','Social','Helpfulness','Sports','Arts','Other'].map(function(c){return '<option value="'+c+'"'+((editItem&&editItem.category===c)?' selected':'')+'>'+c+'</option>';}).join('')+'</select></div>'+
      '<div><label class="form-label">Date *</label><input id="con-date" class="form-control" type="date" value="'+(editItem?editItem.date:today)+'"/></div>'+
      '<div style="grid-column:1/-1"><label class="form-label">Description *</label><textarea id="con-desc" class="form-control" rows="3" placeholder="Describe the conduct incident or positive behaviour...">'+(_escH(editItem?editItem.description:'')||'')+'</textarea></div>'+
    '</div>'+
    '<div style="display:flex;gap:8px;margin-top:14px">'+
      '<button class="btn btn-primary" onclick="_saveConductRecord(\''+_escH(editId||'')+'\')"><i class="fas fa-save"></i> '+(editItem?'Update':'Add Record')+'</button>'+
      (editItem?'<button class="btn btn-secondary" onclick="window._conductEditId=null;renderTeacherConduct()">Cancel</button>':'')+
    '</div>'+
  '</div>';

  var content = form+
    '<div style="background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06)">'+
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;flex-wrap:wrap;gap:10px">'+
        '<h3 style="margin:0;font-size:15px;font-weight:800;color:#0F2050"><i class="fas fa-star" style="color:#C4893A;margin-right:8px"></i>Conduct Records — '+(cls?_escH(cls.name):'My Class')+' ('+records.length+')</h3>'+
        '<select class="form-control" style="max-width:180px" onchange="window._conductFilter=this.value;renderTeacherConduct()">'+stuOpts+'</select>'+
      '</div>'+
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">'+
        '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Student</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Type</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Category</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Date</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Description</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Actions</th>'+
        '</tr></thead>'+
        '<tbody>'+rows+'</tbody>'+
      '</table></div>'+
    '</div>';

  renderLayout('teacher-conduct', content, 'Conduct Records', cls ? cls.name : 'My Class');
}

window._saveConductRecord = function(editId) {
  var studentId = document.getElementById('con-student').value;
  var type = document.getElementById('con-type').value;
  var category = document.getElementById('con-cat').value;
  var date = document.getElementById('con-date').value;
  var description = (document.getElementById('con-desc').value||'').trim();
  if (!studentId) { showToast('Please select a student', 'error'); return; }
  if (!description) { showToast('Description is required', 'error'); return; }
  if (!date) { showToast('Date is required', 'error'); return; }
  var user = Session.current();
  if (editId) {
    DB.updateConductRecord(editId, { studentId: studentId, type: type, category: category, date: date, description: description, recordedBy: user.name });
    showToast('Record updated!', 'success');
  } else {
    DB.addConductRecord({ id: DB.genId('con'), studentId: studentId, type: type, category: category, date: date, description: description, recordedBy: user.name });
    showToast('Record added!', 'success');
  }
  window._conductEditId = null;
  renderTeacherConduct();
};

window._deleteConductRecord = function(id) {
  confirmDialog('Delete this conduct record?', function() {
    DB.deleteConductRecord(id);
    showToast('Deleted', 'success');
    renderTeacherConduct();
  });
};

// ============================================================
// SUBADMIN — PTM SLOT MANAGER
// ============================================================
function renderTeacherPTM() {
  var user = Session.current();
  if (!user || user.role !== 'subadmin') { renderLogin(); return; }
  var classId = user.assignedClass;
  var cls = DB.getClass(classId);
  var slots = DB.getPTMSlots(classId);
  var today = new Date().toISOString().split('T')[0];
  var data = DB.get();

  var available = slots.filter(function(s){return s.status==='Available';});
  var booked = slots.filter(function(s){return s.status==='Booked';});

  var availRows = available.length === 0
    ? '<tr><td colspan="4" style="text-align:center;padding:24px;color:#94a3b8">No available slots.</td></tr>'
    : available.map(function(s) {
        return '<tr style="border-bottom:1px solid #f1f5f9">'+
          '<td style="padding:10px 12px;color:#374151;font-weight:600">'+(s.date||'—')+'</td>'+
          '<td style="padding:10px 12px;color:#475569">'+(s.time||'—')+'</td>'+
          '<td style="padding:10px 12px;color:#475569">'+(s.duration||'15 min')+'</td>'+
          '<td style="padding:10px 12px">'+
            '<span style="background:#d1fae5;color:#065f46;padding:2px 9px;border-radius:6px;font-size:11px;font-weight:700">Available</span>'+
            ' <button class="btn btn-sm btn-danger" onclick="_deletePTMSlot(\''+s.id+'\')"><i class="fas fa-trash"></i></button>'+
          '</td>'+
        '</tr>';
      }).join('');

  var bookedRows = booked.length === 0
    ? '<tr><td colspan="6" style="text-align:center;padding:24px;color:#94a3b8">No bookings yet.</td></tr>'
    : booked.map(function(s) {
        var parent = s.bookedBy ? DB.getUser(s.bookedBy) : null;
        var parentName = parent ? _escH(parent.name) : 'Unknown';
        var parentPhone = parent ? _escH(parent.phone||'') : '';
        var children = parent && parent.childIds ? (data.students||[]).filter(function(st){return !st.deleted&&parent.childIds.includes(st.id)&&st.classId===classId;}) : [];
        var childNames = children.map(function(c){return _escH(c.name);}).join(', ');
        return '<tr style="border-bottom:1px solid #f1f5f9">'+
          '<td style="padding:10px 12px;color:#374151;font-weight:600">'+(s.date||'—')+'</td>'+
          '<td style="padding:10px 12px;color:#475569">'+(s.time||'—')+'</td>'+
          '<td style="padding:10px 12px;color:#475569">'+(s.duration||'15 min')+'</td>'+
          '<td style="padding:10px 12px;font-weight:600;color:#0F2050">'+parentName+'</td>'+
          '<td style="padding:10px 12px;color:#64748b">'+(childNames||'—')+'</td>'+
          '<td style="padding:10px 12px">'+
            (parentPhone ? '<a href="tel:'+parentPhone+'" style="color:#1AA6CA;font-size:12px">'+parentPhone+'</a>' : '—')+
            ' <button class="btn btn-sm btn-secondary" onclick="_cancelTeacherPTMSlot(\''+s.id+'\')"><i class="fas fa-times"></i> Cancel</button>'+
          '</td>'+
        '</tr>';
      }).join('');

  var form = '<div style="background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06);margin-bottom:20px">'+
    '<h3 style="margin:0 0 16px;font-size:15px;font-weight:800;color:#0F2050"><i class="fas fa-plus" style="color:#C4893A;margin-right:8px"></i>Create PTM Slot</h3>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px">'+
      '<div><label class="form-label">Date *</label><input id="ptm-date" class="form-control" type="date" value="'+today+'"/></div>'+
      '<div><label class="form-label">Time *</label><input id="ptm-time" class="form-control" type="time" value="09:00"/></div>'+
      '<div><label class="form-label">Duration</label><select id="ptm-dur" class="form-control">'+['15 min','30 min','45 min'].map(function(d){return '<option value="'+d+'">'+d+'</option>';}).join('')+'</select></div>'+
    '</div>'+
    '<button class="btn btn-primary" onclick="_addPTMSlot()" style="margin-top:14px"><i class="fas fa-plus"></i> Add Slot</button>'+
  '</div>';

  var content = form+
    '<div style="background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06);margin-bottom:20px">'+
      '<h3 style="margin:0 0 14px;font-size:15px;font-weight:800;color:#0F2050"><i class="fas fa-calendar-check" style="color:#10b981;margin-right:8px"></i>Booked Slots ('+booked.length+')</h3>'+
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">'+
        '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Date</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Time</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Duration</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Parent</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Child</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Contact / Action</th>'+
        '</tr></thead>'+
        '<tbody>'+bookedRows+'</tbody>'+
      '</table></div>'+
    '</div>'+
    '<div style="background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06)">'+
      '<h3 style="margin:0 0 14px;font-size:15px;font-weight:800;color:#0F2050"><i class="fas fa-clock" style="color:#C4893A;margin-right:8px"></i>Available Slots ('+available.length+')</h3>'+
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">'+
        '<thead><tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0">'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Date</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Time</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Duration</th>'+
          '<th style="text-align:left;padding:10px 12px;color:#64748b;font-weight:700">Status / Action</th>'+
        '</tr></thead>'+
        '<tbody>'+availRows+'</tbody>'+
      '</table></div>'+
    '</div>';

  renderLayout('teacher-ptm', content, 'PTM Slots', cls ? cls.name : 'My Class');
}

window._addPTMSlot = function() {
  var date = document.getElementById('ptm-date').value;
  var time = document.getElementById('ptm-time').value;
  var duration = document.getElementById('ptm-dur').value;
  if (!date || !time) { showToast('Date and time are required', 'error'); return; }
  var user = Session.current();
  var classId = user.assignedClass;
  // Format time as 12h
  var t = time.split(':');
  var h = parseInt(t[0]);
  var m = t[1];
  var ampm = h >= 12 ? 'PM' : 'AM';
  var h12 = h % 12 || 12;
  var timeStr = h12 + ':' + m + ' ' + ampm;
  DB.addPTMSlot({ id: DB.genId('ptm'), classId: classId, date: date, time: timeStr, teacherName: user.name, duration: duration, status: 'Available', bookedBy: null });
  showToast('Slot added!', 'success');
  renderTeacherPTM();
};

window._deletePTMSlot = function(id) {
  confirmDialog('Delete this PTM slot?', function() {
    DB.deletePTMSlot(id);
    showToast('Slot deleted', 'success');
    renderTeacherPTM();
  });
};

window._cancelTeacherPTMSlot = function(id) {
  confirmDialog('Cancel this booking? The slot will become available again.', function() {
    DB.cancelPTMSlot(id);
    showToast('Booking cancelled', 'success');
    renderTeacherPTM();
  });
};

// ==================== ROUTES ====================
registerRoute('teacher-homework', renderTeacherHomework);
registerRoute('teacher-achievements', renderTeacherAchievements);
registerRoute('teacher-health', renderTeacherHealth);
registerRoute('teacher-conduct', renderTeacherConduct);
registerRoute('teacher-ptm', renderTeacherPTM);

// ==================== ROUTE ====================
registerRoute('teachers', renderTeachers);

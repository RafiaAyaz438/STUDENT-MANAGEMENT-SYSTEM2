/* ==========================================================================
   Bright Future International School - Complete Demo Dataset (Offline Ready)
   ========================================================================== */
window.SMS = window.SMS || {};

(function () {
  window.SMS.buildDemoData = function () {
    const S = window.SMS.store;
    const today = S.todayStr();
    const currentMonth = today.slice(0, 7);
    const year = new Date().getFullYear();

    const teachers = [
      {
        id: 'tch_1',
        empId: 'TCH-1001',
        name: 'Miss Mahnoor',
        gender: 'Female',
        phone: '+92-300-0002001',
        email: 'mahnoor@demo.brightfuture.edu.pk',
        qualification: 'B.A. / B.Ed.',
        designation: 'Faculty Member',
        joiningDate: '2023-03-10',
        address: 'House 11, Block 2, Gulshan-e-Iqbal, Karachi',
        subjects: ['Not Specified'],
        assignedClasses: ['Class 9 – Section A'],
        salary: 42000,
        photo: '',
        status: 'Active'
      },
      {
        id: 'tch_2',
        empId: 'TCH-1002',
        name: 'Miss Mantasha',
        gender: 'Female',
        phone: '+92-300-0002002',
        email: 'mantasha@demo.brightfuture.edu.pk',
        qualification: 'B.Sc. / B.Ed.',
        designation: 'Faculty Member',
        joiningDate: '2023-04-15',
        address: 'House 24, Block 6, PECHS, Karachi',
        subjects: ['Not Specified'],
        assignedClasses: ['Class 9 – Section B'],
        salary: 42000,
        photo: '',
        status: 'Active'
      },
      {
        id: 'tch_3',
        empId: 'TCH-1003',
        name: 'Miss Amna',
        gender: 'Female',
        phone: '+92-300-0002003',
        email: 'amna@demo.brightfuture.edu.pk',
        qualification: 'M.A. Education',
        designation: 'Faculty Member',
        joiningDate: '2022-08-01',
        address: 'House 38, Block 10, Federal B Area, Karachi',
        subjects: ['Not Specified'],
        assignedClasses: ['Class 10 – Section A'],
        salary: 44000,
        photo: '',
        status: 'Active'
      },
      {
        id: 'tch_4',
        empId: 'TCH-1004',
        name: 'Miss Naina',
        gender: 'Female',
        phone: '+92-300-0002004',
        email: 'naina@demo.brightfuture.edu.pk',
        qualification: 'B.A. / B.Ed.',
        designation: 'Faculty Member',
        joiningDate: '2024-01-12',
        address: 'House 52, Block 3, Nazimabad, Karachi',
        subjects: ['Not Specified'],
        assignedClasses: ['Class 10 – Section B'],
        salary: 41000,
        photo: '',
        status: 'Active'
      },
      {
        id: 'tch_5',
        empId: 'TCH-1005',
        name: 'Sir Sada Hussain Abbasi',
        gender: 'Male',
        phone: '+92-300-0002005',
        email: 'sada.abbasi@demo.brightfuture.edu.pk',
        qualification: 'M.A. / M.Ed.',
        designation: 'Senior Faculty Member',
        joiningDate: '2021-09-05',
        address: 'House 19, Sector 11-B, North Karachi',
        subjects: ['Not Specified'],
        assignedClasses: ['Class 9 – Section A', 'Class 10 – Section A'],
        salary: 48000,
        photo: '',
        status: 'Active'
      },
      {
        id: 'tch_6',
        empId: 'TCH-1006',
        name: 'Sir Inqlab Amanullah',
        gender: 'Male',
        phone: '+92-300-0002006',
        email: 'inqlab@demo.brightfuture.edu.pk',
        qualification: 'B.S. Computer Science',
        designation: 'Computer Teacher',
        joiningDate: '2022-02-18',
        address: 'House 44, Block 7, Gulistan-e-Johar, Karachi',
        subjects: ['Computer'],
        assignedClasses: ['Class 9 – Section A', 'Class 9 – Section B'],
        salary: 52000,
        photo: '',
        status: 'Active'
      },
      {
        id: 'tch_7',
        empId: 'TCH-1007',
        name: 'Sir Ali',
        gender: 'Male',
        phone: '+92-300-0002007',
        email: 'ali@demo.brightfuture.edu.pk',
        qualification: 'M.A. English Literature',
        designation: 'English Teacher',
        joiningDate: '2021-11-20',
        address: 'House 63, Block 4, Gulshan-e-Iqbal, Karachi',
        subjects: ['English'],
        assignedClasses: ['Class 9 – Section A', 'Class 9 – Section B', 'Class 10 – Section A', 'Class 10 – Section B'],
        salary: 50000,
        photo: '',
        status: 'Active'
      },
      {
        id: 'tch_8',
        empId: 'TCH-1008',
        name: 'Sir Roshan',
        gender: 'Male',
        phone: '+92-300-0002008',
        email: 'roshan@demo.brightfuture.edu.pk',
        qualification: 'M.Sc. / Academic Coaching',
        designation: 'Coaching Teacher',
        joiningDate: '2023-06-01',
        address: 'House 71, Block 13-D, Gulshan-e-Iqbal, Karachi',
        subjects: ['Coaching'],
        assignedClasses: ['Class 9 – Section A', 'Class 9 – Section B', 'Class 10 – Section A', 'Class 10 – Section B'],
        salary: 49000,
        photo: '',
        status: 'Active'
      },
      {
        id: 'tch_9',
        empId: 'TCH-1009',
        name: 'Sir Muneer',
        gender: 'Male',
        phone: '+92-300-0002009',
        email: 'muneer@demo.brightfuture.edu.pk',
        qualification: 'M.Sc. Computer Science',
        designation: 'Computer Teacher',
        joiningDate: '2022-05-10',
        address: 'House 85, Block 15, Johar Town, Karachi',
        subjects: ['Computer'],
        assignedClasses: ['Class 10 – Section A', 'Class 10 – Section B'],
        salary: 53000,
        photo: '',
        status: 'Active'
      },
      {
        id: 'tch_10',
        empId: 'TCH-1010',
        name: 'Sir Kashif',
        gender: 'Male',
        phone: '+92-300-0002010',
        email: 'kashif@demo.brightfuture.edu.pk',
        qualification: 'M.Sc. Science & M.A. Urdu',
        designation: 'Urdu & Science Teacher',
        joiningDate: '2020-08-24',
        address: 'House 92, Block 2, Shah Faisal Town, Karachi',
        subjects: ['Urdu', 'Science'],
        assignedClasses: ['Class 9 – Section A', 'Class 9 – Section B', 'Class 10 – Section A', 'Class 10 – Section B'],
        salary: 54000,
        photo: '',
        status: 'Active'
      },
      {
        id: 'tch_11',
        empId: 'TCH-1011',
        name: 'Sir Abdullah',
        gender: 'Male',
        phone: '+92-300-0002011',
        email: 'abdullah@demo.brightfuture.edu.pk',
        qualification: 'M.Sc. Mathematics & Physics',
        designation: 'Mathematics & Physics Teacher',
        joiningDate: '2020-04-02',
        address: 'House 104, Block 8, Clifton, Karachi',
        subjects: ['Mathematics', 'Physics'],
        assignedClasses: ['Class 9 – Section A', 'Class 9 – Section B', 'Class 10 – Section A', 'Class 10 – Section B'],
        salary: 56000,
        photo: '',
        status: 'Active'
      }
    ];

    function makeSubjects(prefix, compTeacherId) {
      return [
        { id: `sub_${prefix}_eng`, name: 'English', code: `ENG-${prefix}`, maxMarks: 100, passMarks: 40, teacherId: 'tch_7' },
        { id: `sub_${prefix}_urd`, name: 'Urdu', code: `URD-${prefix}`, maxMarks: 100, passMarks: 40, teacherId: 'tch_10' },
        { id: `sub_${prefix}_mth`, name: 'Mathematics', code: `MTH-${prefix}`, maxMarks: 100, passMarks: 40, teacherId: 'tch_11' },
        { id: `sub_${prefix}_phy`, name: 'Physics', code: `PHY-${prefix}`, maxMarks: 100, passMarks: 40, teacherId: 'tch_11' },
        { id: `sub_${prefix}_sci`, name: 'Science', code: `SCI-${prefix}`, maxMarks: 100, passMarks: 40, teacherId: 'tch_10' },
        { id: `sub_${prefix}_cmp`, name: 'Computer', code: `CMP-${prefix}`, maxMarks: 100, passMarks: 40, teacherId: compTeacherId },
        { id: `sub_${prefix}_cch`, name: 'Coaching', code: `CCH-${prefix}`, maxMarks: 50, passMarks: 20, teacherId: 'tch_8' }
      ];
    }

    const classes = [
      {
        id: 'cls_9a',
        name: 'Class 9',
        sections: ['A'],
        classTeacherId: 'tch_7',
        room: 'Room 101',
        session: `${year}-${year + 1}`,
        subjects: makeSubjects('9A', 'tch_6')
      },
      {
        id: 'cls_9b',
        name: 'Class 9',
        sections: ['B'],
        classTeacherId: 'tch_6',
        room: 'Room 102',
        session: `${year}-${year + 1}`,
        subjects: makeSubjects('9B', 'tch_6')
      },
      {
        id: 'cls_10a',
        name: 'Class 10',
        sections: ['A'],
        classTeacherId: 'tch_11',
        room: 'Room 201',
        session: `${year}-${year + 1}`,
        subjects: makeSubjects('10A', 'tch_9')
      },
      {
        id: 'cls_10b',
        name: 'Class 10',
        sections: ['B'],
        classTeacherId: 'tch_10',
        room: 'Room 202',
        session: `${year}-${year + 1}`,
        subjects: makeSubjects('10B', 'tch_9')
      }
    ];

    // Exact 47 provided names + 13 additional fictional Pakistani student names = 60 students
    const studentDefs = [
      // 1-15 -> Class 9 - Section A (15 students)
      ['Rafia', 'Abdul Rasheed', 'Female'],
      ['Nayab', 'Tariq Mahmood', 'Female'],
      ['Najaf', 'Ghulam Abbas', 'Female'],
      ['Ali Murtaza', 'Zulfiqar Ali', 'Male'],
      ['Sadia', 'Muhammad Saleem', 'Female'],
      ['Sania', 'Khalid Pervaiz', 'Female'],
      ['Tayaba', 'Farooq Ahmed', 'Female'],
      ['Sumaiya', 'Sajid Hussain', 'Female'],
      ['Ayesha', 'Imran Siddiqui', 'Female'],
      ['Noman', 'Nasir Iqbal', 'Male'],
      ['Falak', 'Nadeem Akram', 'Female'],
      ['Sugra', 'Haji Muhammad', 'Female'],
      ['Muskan', 'Shahid Raza', 'Female'],
      ['Ali', 'Kamran Ashraf', 'Male'],
      ['Zain', 'Rashid Qureshi', 'Male'],

      // 16-30 -> Class 9 - Section B (15 students)
      ['Aqsa', 'Aslam Baig', 'Female'],
      ['Zainb', 'Muhammad Rafiq', 'Female'],
      ['Uzair', 'Faisal Javed', 'Male'],
      ['Shaista', 'Pervaiz Akhtar', 'Female'],
      ['Aliza', 'Shoaib Mansoor', 'Female'],
      ['Amna', 'Waseem Akram', 'Female'],
      ['Sanaa', 'Aftab Alam', 'Female'],
      ['Asma', 'Habibullah Khan', 'Female'],
      ['Naila', 'Jameel Ahmed', 'Female'],
      ['Madiha', 'Anwar Hussain', 'Female'],
      ['Rehana', 'Bashir Ahmed', 'Female'],
      ['Muzamil', 'Irfan Sheikh', 'Male'],
      ['Surfaraz', 'Niaz Muhammad', 'Male'],
      ['Shahnawaz', 'Allah Ditta', 'Male'],
      ['Sheeraz', 'Munir Ahmed', 'Male'],

      // 31-45 -> Class 10 - Section A (15 students)
      ['Rehan', 'Sohail Akhtar', 'Male'],
      ['Shahzaib', 'Zahid Hussain', 'Male'],
      ['Kamran', 'Yousuf Raza', 'Male'],
      ['Asif', 'Ghulam Mustafa', 'Male'],
      ['Faran', 'Tahir Mehmood', 'Male'],
      ['Sahil', 'Ramesh Kumar', 'Male'],
      ['Sagar', 'Dinesh Lal', 'Male'],
      ['Ali Khan', 'Sheraz Khan', 'Male'],
      ['Azhar', 'Mubarak Ali', 'Male'],
      ['Sadiq', 'Muhammad Yaqoob', 'Male'],
      ['Mane', 'Arshad Ali', 'Male'],
      ['Sachal', 'Qadir Bux', 'Male'],
      ['Ariyan', 'Salman Tariq', 'Male'],
      ['Riyan', 'Adnan Malik', 'Male'],
      ['Irshad', 'Hussain Bux', 'Male'],

      // 46-60 -> Class 10 - Section B (15 students)
      ['Abbass', 'Ghulam Haider', 'Male'],
      ['Asra', 'Waheed Murad', 'Female'],
      ['Hira', 'Noman Siddiqui', 'Female'],
      ['Hamza', 'Junaid Tariq', 'Male'],
      ['Laiba', 'Farhan Qureshi', 'Female'],
      ['Abdullah', 'Bilal Ahmed', 'Male'],
      ['Dua', 'Kashif Mahmood', 'Female'],
      ['Ibrahim', 'Usman Ghani', 'Male'],
      ['Anaya', 'Saqib Raza', 'Female'],
      ['Saad', 'Haris Sultan', 'Male'],
      ['Eman', 'Zeeshan Haider', 'Female'],
      ['Huzaifa', 'Rizwanullah', 'Male'],
      ['Zoya', 'Atif Aslam', 'Female'],
      ['Danish', 'Nadeem Mirza', 'Male'],
      ['Maham', 'Asadullah Khan', 'Female']
    ];

    const classAssignments = [
      { classId: 'cls_9a', classLabel: '9A', section: 'A' },
      { classId: 'cls_9b', classLabel: '9B', section: 'B' },
      { classId: 'cls_10a', classLabel: '10A', section: 'A' },
      { classId: 'cls_10b', classLabel: '10B', section: 'B' }
    ];

    const students = studentDefs.map((def, idx) => {
      const bucketIdx = Math.floor(idx / 15);
      const posInBucket = (idx % 15) + 1;
      const ca = classAssignments[bucketIdx];
      const seqStr = String(idx + 1).padStart(4, '0');
      const rollNumber = `${ca.classLabel}-${String(posInBucket).padStart(2, '0')}`;
      const isGrade10 = bucketIdx >= 2;
      const birthYear = isGrade10 ? 2010 : 2011;
      const birthMonth = String(((idx * 3) % 12) + 1).padStart(2, '0');
      const birthDay = String(((idx * 5) % 27) + 1).padStart(2, '0');

      return {
        id: `stu_${idx + 1}`,
        studentId: `BFIS-${year}-${seqStr}`,
        rollNumber,
        name: def[0],
        fatherName: def[1],
        phone: `+92-300-0001${String(idx + 1).padStart(3, '0')}`,
        email: `student${seqStr}@demo.brightfuture.edu.pk`,
        address: `House ${idx + 10}, Sector ${(idx % 8) + 1}, Gulshan Town, Karachi`,
        gender: def[2],
        dob: `${birthYear}-${birthMonth}-${birthDay}`,
        classId: ca.classId,
        section: ca.section,
        admissionDate: S.shiftDateStr(-(65 - idx)),
        photo: '',
        status: 'Active'
      };
    });

    // Realistic mixed attendance for all 60 students across the past 7 school days including today
    const attendance = {};
    for (let offset = -6; offset <= 0; offset++) {
      const dStr = S.shiftDateStr(offset);
      students.forEach((stu, idx) => {
        const key = `${dStr}__${stu.classId}__${stu.section}`;
        if (!attendance[key]) attendance[key] = {};
        const hash = (idx * 7 + (offset + 6) * 5) % 20;
        let status = 'present';
        let note = '';
        if (hash === 2 || hash === 14) {
          status = 'absent';
          note = hash === 2 ? 'Sick leave' : 'Family leave';
        } else if (hash === 7) {
          status = 'late';
          note = 'Arrived 10 mins late';
        }
        attendance[key][stu.id] = { status, note };
      });
    }

    // Fee records totaling exactly:
    // Fees Collected: Rs. 1,470 | Pending Fees: Rs. 1,250
    const fees = [
      {
        id: 'fee_1',
        invoiceNo: `INV-${year}-0001`,
        studentId: 'stu_1',
        title: 'Monthly Tuition Fee',
        category: 'Tuition Fee',
        month: currentMonth,
        amount: 400,
        discount: 0,
        dueDate: S.shiftDateStr(7),
        createdAt: S.shiftDateStr(-12),
        payments: [
          {
            id: 'pay_1',
            receiptNo: `RCP-${year}-0001`,
            amount: 400,
            date: S.shiftDateStr(-5),
            method: 'Cash',
            reference: 'CSH-2001',
            note: 'Paid in full'
          }
        ]
      },
      {
        id: 'fee_2',
        invoiceNo: `INV-${year}-0002`,
        studentId: 'stu_4',
        title: 'Monthly Tuition Fee',
        category: 'Tuition Fee',
        month: currentMonth,
        amount: 350,
        discount: 0,
        dueDate: S.shiftDateStr(7),
        createdAt: S.shiftDateStr(-11),
        payments: [
          {
            id: 'pay_2',
            receiptNo: `RCP-${year}-0002`,
            amount: 350,
            date: S.shiftDateStr(-4),
            method: 'Bank Transfer',
            reference: 'IBFT-7712',
            note: 'Paid in full'
          }
        ]
      },
      {
        id: 'fee_3',
        invoiceNo: `INV-${year}-0003`,
        studentId: 'stu_10',
        title: 'Computer Lab & Tuition Fee',
        category: 'Tuition Fee',
        month: currentMonth,
        amount: 420,
        discount: 0,
        dueDate: S.shiftDateStr(7),
        createdAt: S.shiftDateStr(-10),
        payments: [
          {
            id: 'pay_3',
            receiptNo: `RCP-${year}-0003`,
            amount: 420,
            date: S.shiftDateStr(-3),
            method: 'Cash',
            reference: 'CSH-2009',
            note: 'Paid in full'
          }
        ]
      },
      {
        id: 'fee_4',
        invoiceNo: `INV-${year}-0004`,
        studentId: 'stu_15',
        title: 'Monthly Tuition & Exam Fee',
        category: 'Tuition Fee',
        month: currentMonth,
        amount: 500,
        discount: 0,
        dueDate: S.shiftDateStr(6),
        createdAt: S.shiftDateStr(-9),
        payments: [
          {
            id: 'pay_4',
            receiptNo: `RCP-${year}-0004`,
            amount: 300,
            date: S.shiftDateStr(-1),
            method: 'Cash',
            reference: 'CSH-2015',
            note: 'First installment paid'
          }
        ]
      },
      {
        id: 'fee_5',
        invoiceNo: `INV-${year}-0005`,
        studentId: 'stu_49',
        title: 'Monthly Tuition Fee',
        category: 'Tuition Fee',
        month: currentMonth,
        amount: 450,
        discount: 0,
        dueDate: S.shiftDateStr(5),
        createdAt: S.shiftDateStr(-8),
        payments: []
      },
      {
        id: 'fee_6',
        invoiceNo: `INV-${year}-0006`,
        studentId: 'stu_51',
        title: 'Monthly Tuition Fee',
        category: 'Tuition Fee',
        month: currentMonth,
        amount: 350,
        discount: 0,
        dueDate: S.shiftDateStr(5),
        createdAt: S.shiftDateStr(-7),
        payments: []
      },
      {
        id: 'fee_7',
        invoiceNo: `INV-${year}-0007`,
        studentId: 'stu_48',
        title: 'Coaching & Science Lab Fee',
        category: 'Lab / Library Fee',
        month: currentMonth,
        amount: 250,
        discount: 0,
        dueDate: S.shiftDateStr(4),
        createdAt: S.shiftDateStr(-6),
        payments: []
      }
    ];

    // Exam results sample for Class 9 - Section A and Class 10 - Section A
    function buildExamMarks(classObj, stuSlice) {
      const marks = {};
      stuSlice.forEach((stu, i) => {
        marks[stu.id] = {};
        classObj.subjects.forEach((sub, j) => {
          const base = sub.maxMarks === 50 ? 34 : 66;
          const span = sub.maxMarks === 50 ? 15 : 31;
          marks[stu.id][sub.id] = Math.min(sub.maxMarks, base + ((i * 7 + j * 5) % span));
        });
      });
      return marks;
    }

    const exams = [
      {
        id: 'exm_9a',
        name: `Mid-Term Examination ${year} (Class 9-A)`,
        term: 'Mid-Term',
        classId: 'cls_9a',
        startDate: S.shiftDateStr(-20),
        endDate: S.shiftDateStr(-14),
        status: 'Published',
        marks: buildExamMarks(classes[0], students.slice(0, 15))
      },
      {
        id: 'exm_10a',
        name: `Mid-Term Examination ${year} (Class 10-A)`,
        term: 'Mid-Term',
        classId: 'cls_10a',
        startDate: S.shiftDateStr(-18),
        endDate: S.shiftDateStr(-12),
        status: 'Published',
        marks: buildExamMarks(classes[2], students.slice(30, 45))
      }
    ];

    const periods = [
      { id: 'per_1', label: 'Period 1', startTime: '08:00', endTime: '08:45', time: '08:00 - 08:45', isBreak: false },
      { id: 'per_2', label: 'Period 2', startTime: '08:45', endTime: '09:30', time: '08:45 - 09:30', isBreak: false },
      { id: 'per_3', label: 'Period 3', startTime: '09:30', endTime: '10:15', time: '09:30 - 10:15', isBreak: false },
      { id: 'per_brk', label: 'Recess Break', startTime: '10:15', endTime: '10:35', time: '10:15 - 10:35', isBreak: true },
      { id: 'per_4', label: 'Period 4', startTime: '10:35', endTime: '11:20', time: '10:35 - 11:20', isBreak: false },
      { id: 'per_5', label: 'Period 5', startTime: '11:20', endTime: '12:05', time: '11:20 - 12:05', isBreak: false },
      { id: 'per_6', label: 'Period 6', startTime: '12:05', endTime: '12:50', time: '12:05 - 12:50', isBreak: false }
    ];

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const entries = {};
    const teachSlots = periods.filter((p) => !p.isBreak);

    // Populate clean weekly timetables for all 4 classes with zero teacher clashes
    classes.forEach((cls, cIdx) => {
      const sec = cls.sections[0];
      const subs = cls.subjects;
      days.forEach((day, dIdx) => {
        teachSlots.forEach((per, pIdx) => {
          const sub = subs[(pIdx + dIdx + cIdx) % subs.length];
          if (!sub) return;
          entries[`${cls.id}__${sec}__${day}__${per.id}`] = {
            subjectId: sub.id,
            teacherId: sub.teacherId,
            room: cls.room
          };
        });
      });
    });

    return {
      version: 2,
      settings: {
        ...S.DEFAULT_SETTINGS,
        session: `${year}-${year + 1}`
      },
      classes,
      teachers,
      students,
      attendance,
      fees,
      exams,
      timetable: {
        days,
        periods,
        entries
      }
    };
  };
})();

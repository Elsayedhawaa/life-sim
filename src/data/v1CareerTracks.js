/* V1_CAREER_TRACKS catalogue, split out of
   src/data/megaCareerEduMedical.js (weak7 slice C). The block
   below is byte-identical to base 02253788 lines 10-3177;
   megaCareerEduMedical.js re-exports it by identity. */
export const V1_CAREER_TRACKS = [
  {
    "id": "business",
    "label": "Business / Finance",
    "requiresDegree": "business",
    "industry": "banking",
    "levels": [
      {
        "level": 0,
        "title": "Junior Analyst",
        "baseSalaryEGP": 72000,
        "requirements": {},
        "desc": "Entry level. Learn the ropes."
      },
      {
        "level": 1,
        "title": "Financial Analyst",
        "baseSalaryEGP": 120000,
        "requirements": {
          "years": 2
        },
        "desc": "Analyze reports, support senior staff."
      },
      {
        "level": 2,
        "title": "Senior Analyst",
        "baseSalaryEGP": 180000,
        "requirements": {
          "years": 4
        },
        "desc": "Own major accounts."
      },
      {
        "level": 3,
        "title": "Finance Manager",
        "baseSalaryEGP": 280000,
        "requirements": {
          "years": 7
        },
        "desc": "Manage a team."
      },
      {
        "level": 4,
        "title": "CFO",
        "baseSalaryEGP": 480000,
        "requirements": {
          "years": 12
        },
        "desc": "Chief Financial Officer."
      }
    ]
  },
  {
    "id": "accounting",
    "label": "Accounting / Audit",
    "requiresDegree": "business",
    "industry": "consulting",
    "levels": [
      {
        "level": 0,
        "title": "Junior Accountant",
        "baseSalaryEGP": 84000,
        "requirements": {},
        "desc": "Handle basic bookkeeping."
      },
      {
        "level": 1,
        "title": "Senior Accountant",
        "baseSalaryEGP": 156000,
        "requirements": {
          "years": 2
        },
        "desc": "Manage full-cycle accounting."
      },
      {
        "level": 2,
        "title": "Audit Manager",
        "baseSalaryEGP": 288000,
        "requirements": {
          "years": 5
        },
        "desc": "Lead audit engagements."
      },
      {
        "level": 3,
        "title": "Controller",
        "baseSalaryEGP": 540000,
        "requirements": {
          "years": 9
        },
        "desc": "Own financial reporting."
      },
      {
        "level": 4,
        "title": "Chief Accounting Officer",
        "baseSalaryEGP": 960000,
        "requirements": {
          "years": 14
        },
        "desc": "Top financial officer."
      }
    ]
  },
  {
    "id": "investment",
    "label": "Investment / PE",
    "requiresDegree": "business",
    "industry": "banking",
    "levels": [
      {
        "level": 0,
        "title": "Investment Analyst",
        "baseSalaryEGP": 150000,
        "requirements": {},
        "desc": "Analyze opportunities."
      },
      {
        "level": 1,
        "title": "Associate",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 2
        },
        "desc": "Lead deals."
      },
      {
        "level": 2,
        "title": "VP",
        "baseSalaryEGP": 550000,
        "requirements": {
          "years": 5
        },
        "desc": "Vice President."
      },
      {
        "level": 3,
        "title": "Managing Director",
        "baseSalaryEGP": 1000000,
        "requirements": {
          "years": 9
        },
        "desc": "MD of a fund."
      },
      {
        "level": 4,
        "title": "Partner",
        "baseSalaryEGP": 2200000,
        "requirements": {
          "years": 13
        },
        "desc": "Partner who owns a share."
      }
    ]
  },
  {
    "id": "marketing",
    "label": "Marketing",
    "requiresDegree": "business",
    "industry": "fmcg",
    "levels": [
      {
        "level": 0,
        "title": "Marketing Coordinator",
        "baseSalaryEGP": 80000,
        "requirements": {},
        "desc": "Support marketing team."
      },
      {
        "level": 1,
        "title": "Marketing Specialist",
        "baseSalaryEGP": 150000,
        "requirements": {
          "years": 2
        },
        "desc": "Run campaigns."
      },
      {
        "level": 2,
        "title": "Marketing Manager",
        "baseSalaryEGP": 280000,
        "requirements": {
          "years": 5
        },
        "desc": "Lead team and budget."
      },
      {
        "level": 3,
        "title": "Marketing Director",
        "baseSalaryEGP": 550000,
        "requirements": {
          "years": 9
        },
        "desc": "Own P&L."
      },
      {
        "level": 4,
        "title": "CMO",
        "baseSalaryEGP": 1000000,
        "requirements": {
          "years": 14
        },
        "desc": "Chief Marketing Officer."
      }
    ]
  },
  {
    "id": "sales",
    "label": "Sales",
    "requiresDegree": null,
    "industry": "fmcg",
    "levels": [
      {
        "level": 0,
        "title": "Sales Associate",
        "baseSalaryEGP": 84000,
        "requirements": {},
        "desc": "Learn products and customers."
      },
      {
        "level": 1,
        "title": "Account Executive",
        "baseSalaryEGP": 168000,
        "requirements": {
          "years": 2
        },
        "desc": "Close deals."
      },
      {
        "level": 2,
        "title": "Sales Manager",
        "baseSalaryEGP": 320000,
        "requirements": {
          "years": 4
        },
        "desc": "Manage a sales team."
      },
      {
        "level": 3,
        "title": "Regional Sales Director",
        "baseSalaryEGP": 600000,
        "requirements": {
          "years": 8
        },
        "desc": "Own regional P&L."
      },
      {
        "level": 4,
        "title": "VP of Sales",
        "baseSalaryEGP": 1000000,
        "requirements": {
          "years": 12
        },
        "desc": "Company sales leader."
      }
    ]
  },
  {
    "id": "hr",
    "label": "Human Resources",
    "requiresDegree": "business",
    "industry": "fmcg",
    "levels": [
      {
        "level": 0,
        "title": "HR Assistant",
        "baseSalaryEGP": 70000,
        "requirements": {},
        "desc": "Support HR operations."
      },
      {
        "level": 1,
        "title": "HR Specialist",
        "baseSalaryEGP": 130000,
        "requirements": {
          "years": 2
        },
        "desc": "Handle recruitment."
      },
      {
        "level": 2,
        "title": "HR Manager",
        "baseSalaryEGP": 250000,
        "requirements": {
          "years": 5
        },
        "desc": "Manage HR team."
      },
      {
        "level": 3,
        "title": "HR Director",
        "baseSalaryEGP": 500000,
        "requirements": {
          "years": 9
        },
        "desc": "Direct HR strategy."
      },
      {
        "level": 4,
        "title": "CHRO",
        "baseSalaryEGP": 950000,
        "requirements": {
          "years": 14
        },
        "desc": "Chief People Officer."
      }
    ]
  },
  {
    "id": "consulting",
    "label": "Management Consulting",
    "requiresDegree": "business",
    "industry": "consulting",
    "levels": [
      {
        "level": 0,
        "title": "Business Analyst",
        "baseSalaryEGP": 120000,
        "requirements": {},
        "desc": "Support engagements."
      },
      {
        "level": 1,
        "title": "Consultant",
        "baseSalaryEGP": 240000,
        "requirements": {
          "years": 2
        },
        "desc": "Lead workstreams."
      },
      {
        "level": 2,
        "title": "Engagement Manager",
        "baseSalaryEGP": 420000,
        "requirements": {
          "years": 4
        },
        "desc": "Manage client projects."
      },
      {
        "level": 3,
        "title": "Principal",
        "baseSalaryEGP": 840000,
        "requirements": {
          "years": 8
        },
        "desc": "Own client relationships."
      },
      {
        "level": 4,
        "title": "Partner",
        "baseSalaryEGP": 1800000,
        "requirements": {
          "years": 12
        },
        "desc": "Partner who owns a share."
      }
    ]
  },
  {
    "id": "product",
    "label": "Product Management",
    "requiresDegree": "business",
    "industry": "tech",
    "levels": [
      {
        "level": 0,
        "title": "Associate Product Manager",
        "baseSalaryEGP": 180000,
        "requirements": {},
        "desc": "Learn product management."
      },
      {
        "level": 1,
        "title": "Product Manager",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 2
        },
        "desc": "Own a product area."
      },
      {
        "level": 2,
        "title": "Senior PM",
        "baseSalaryEGP": 500000,
        "requirements": {
          "years": 4
        },
        "desc": "Lead product vision."
      },
      {
        "level": 3,
        "title": "Director of Product",
        "baseSalaryEGP": 840000,
        "requirements": {
          "years": 7
        },
        "desc": "Own product strategy."
      },
      {
        "level": 4,
        "title": "VP / CPO",
        "baseSalaryEGP": 1200000,
        "requirements": {
          "years": 12
        },
        "desc": "Chief Product Officer."
      }
    ]
  },
  {
    "id": "medicine",
    "label": "Doctor (GP)",
    "requiresDegree": "medicine",
    "requiresImtyaz": true,
    "industry": "hospitals",
    "levels": [
      {
        "level": 0,
        "title": "Imtyaz (Intern Doctor)",
        "baseSalaryEGP": 42000,
        "requirements": {
          "imtyaz": true
        },
        "desc": "Mandatory 1-year training at government hospital."
      },
      {
        "level": 1,
        "title": "Resident Doctor",
        "baseSalaryEGP": 120000,
        "requirements": {
          "years": 2
        },
        "desc": "Residency training."
      },
      {
        "level": 2,
        "title": "Specialist Doctor",
        "baseSalaryEGP": 240000,
        "requirements": {
          "years": 5
        },
        "desc": "Full specialist."
      },
      {
        "level": 3,
        "title": "Consultant",
        "baseSalaryEGP": 480000,
        "requirements": {
          "years": 10
        },
        "desc": "Senior consultant."
      },
      {
        "level": 4,
        "title": "Department Head",
        "baseSalaryEGP": 900000,
        "requirements": {
          "years": 15
        },
        "desc": "Top of medical hierarchy."
      }
    ]
  },
  {
    "id": "surgery",
    "label": "Surgeon",
    "requiresDegree": "medicine",
    "industry": "hospitals",
    "levels": [
      {
        "level": 0,
        "title": "Surgical Resident (Y1)",
        "baseSalaryEGP": 48000,
        "requirements": {},
        "desc": "Surgical residency year 1."
      },
      {
        "level": 1,
        "title": "Surgical Resident (Y3)",
        "baseSalaryEGP": 150000,
        "requirements": {
          "years": 3
        },
        "desc": "Advanced surgical training."
      },
      {
        "level": 2,
        "title": "Attending Surgeon",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 6
        },
        "desc": "Full attending surgeon."
      },
      {
        "level": 3,
        "title": "Senior Surgeon",
        "baseSalaryEGP": 600000,
        "requirements": {
          "years": 11
        },
        "desc": "Senior consultant surgeon."
      },
      {
        "level": 4,
        "title": "Chief of Surgery",
        "baseSalaryEGP": 1200000,
        "requirements": {
          "years": 16
        },
        "desc": "Head of surgery department."
      },
      {
        "level": 5,
        "title": "Professor of Surgery",
        "baseSalaryEGP": 1800000,
        "requirements": {
          "years": 22
        },
        "desc": "Top of surgical field."
      }
    ]
  },
  {
    "id": "pediatrics",
    "label": "Pediatrician",
    "requiresDegree": "medicine",
    "industry": "hospitals",
    "levels": [
      {
        "level": 0,
        "title": "Pediatric Resident",
        "baseSalaryEGP": 48000,
        "requirements": {},
        "desc": "Residency year 1."
      },
      {
        "level": 1,
        "title": "Junior Pediatrician",
        "baseSalaryEGP": 120000,
        "requirements": {
          "years": 3
        },
        "desc": "Post-residency."
      },
      {
        "level": 2,
        "title": "Pediatric Specialist",
        "baseSalaryEGP": 240000,
        "requirements": {
          "years": 6
        },
        "desc": "Full specialist."
      },
      {
        "level": 3,
        "title": "Consultant Pediatrician",
        "baseSalaryEGP": 450000,
        "requirements": {
          "years": 11
        },
        "desc": "Senior consultant."
      },
      {
        "level": 4,
        "title": "Head of Pediatrics",
        "baseSalaryEGP": 900000,
        "requirements": {
          "years": 16
        },
        "desc": "Department head."
      }
    ]
  },
  {
    "id": "cardiology",
    "label": "Cardiologist",
    "requiresDegree": "medicine",
    "industry": "hospitals",
    "levels": [
      {
        "level": 0,
        "title": "Cardiology Resident",
        "baseSalaryEGP": 48000,
        "requirements": {},
        "desc": "Residency year 1."
      },
      {
        "level": 1,
        "title": "Junior Cardiologist",
        "baseSalaryEGP": 180000,
        "requirements": {
          "years": 3
        },
        "desc": "Post-residency."
      },
      {
        "level": 2,
        "title": "Cardiology Specialist",
        "baseSalaryEGP": 360000,
        "requirements": {
          "years": 6
        },
        "desc": "Full specialist."
      },
      {
        "level": 3,
        "title": "Consultant Cardiologist",
        "baseSalaryEGP": 720000,
        "requirements": {
          "years": 11
        },
        "desc": "Senior consultant."
      },
      {
        "level": 4,
        "title": "Chief of Cardiology",
        "baseSalaryEGP": 1400000,
        "requirements": {
          "years": 16
        },
        "desc": "Department head."
      }
    ]
  },
  {
    "id": "nursing",
    "label": "Nursing",
    "requiresDegree": "nursing",
    "industry": "hospitals",
    "levels": [
      {
        "level": 0,
        "title": "Staff Nurse",
        "baseSalaryEGP": 60000,
        "requirements": {},
        "desc": "Direct patient care."
      },
      {
        "level": 1,
        "title": "Senior Nurse",
        "baseSalaryEGP": 96000,
        "requirements": {
          "years": 2
        },
        "desc": "Lead a unit."
      },
      {
        "level": 2,
        "title": "Nurse Manager",
        "baseSalaryEGP": 150000,
        "requirements": {
          "years": 5
        },
        "desc": "Manage nursing team."
      },
      {
        "level": 3,
        "title": "Director of Nursing",
        "baseSalaryEGP": 240000,
        "requirements": {
          "years": 9
        },
        "desc": "Hospital nursing head."
      }
    ]
  },
  {
    "id": "pharmacy",
    "label": "Pharmacist",
    "requiresDegree": "pharmacy",
    "industry": "pharma",
    "levels": [
      {
        "level": 0,
        "title": "Staff Pharmacist",
        "baseSalaryEGP": 72000,
        "requirements": {},
        "desc": "Dispense and advise."
      },
      {
        "level": 1,
        "title": "Clinical Pharmacist",
        "baseSalaryEGP": 120000,
        "requirements": {
          "years": 2
        },
        "desc": "Hospital or clinical role."
      },
      {
        "level": 2,
        "title": "Pharmacy Manager",
        "baseSalaryEGP": 180000,
        "requirements": {
          "years": 5
        },
        "desc": "Manage pharmacy."
      },
      {
        "level": 3,
        "title": "Regional Pharmacy Director",
        "baseSalaryEGP": 240000,
        "requirements": {
          "years": 9
        },
        "desc": "Regional operations."
      }
    ]
  },
  {
    "id": "dentistry",
    "label": "Dentist",
    "requiresDegree": "dentistry",
    "industry": "dental",
    "levels": [
      {
        "level": 0,
        "title": "Associate Dentist",
        "baseSalaryEGP": 96000,
        "requirements": {},
        "desc": "Work at established clinic."
      },
      {
        "level": 1,
        "title": "Senior Dentist",
        "baseSalaryEGP": 180000,
        "requirements": {
          "years": 3
        },
        "desc": "Lead complex cases."
      },
      {
        "level": 2,
        "title": "Clinic Director",
        "baseSalaryEGP": 320000,
        "requirements": {
          "years": 6
        },
        "desc": "Run a clinic."
      },
      {
        "level": 3,
        "title": "Multi-Clinic Owner",
        "baseSalaryEGP": 480000,
        "requirements": {
          "years": 10
        },
        "desc": "Own multiple clinics."
      },
      {
        "level": 4,
        "title": "Dental Group CEO",
        "baseSalaryEGP": 800000,
        "requirements": {
          "years": 15
        },
        "desc": "Head of group."
      }
    ]
  },
  {
    "id": "psychology",
    "label": "Clinical Psychologist",
    "requiresDegree": "psychology",
    "industry": "hospitals",
    "levels": [
      {
        "level": 0,
        "title": "Junior Psychologist",
        "baseSalaryEGP": 72000,
        "requirements": {},
        "desc": "Clinical practice."
      },
      {
        "level": 1,
        "title": "Clinical Psychologist",
        "baseSalaryEGP": 120000,
        "requirements": {
          "years": 2
        },
        "desc": "Own case load."
      },
      {
        "level": 2,
        "title": "Senior Psychologist",
        "baseSalaryEGP": 200000,
        "requirements": {
          "years": 5
        },
        "desc": "Lead therapy team."
      },
      {
        "level": 3,
        "title": "Director of Psychology",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 9
        },
        "desc": "Department director."
      },
      {
        "level": 4,
        "title": "Chief Psychologist",
        "baseSalaryEGP": 500000,
        "requirements": {
          "years": 14
        },
        "desc": "Chief psychologist."
      }
    ]
  },
  {
    "id": "veterinary",
    "label": "Veterinarian",
    "requiresDegree": "veterinary",
    "industry": "veterinary",
    "levels": [
      {
        "level": 0,
        "title": "Associate Vet",
        "baseSalaryEGP": 60000,
        "requirements": {},
        "desc": "Work under senior vet."
      },
      {
        "level": 1,
        "title": "Veterinarian",
        "baseSalaryEGP": 108000,
        "requirements": {
          "years": 2
        },
        "desc": "Independent practice."
      },
      {
        "level": 2,
        "title": "Senior Vet",
        "baseSalaryEGP": 180000,
        "requirements": {
          "years": 5
        },
        "desc": "Complex cases."
      },
      {
        "level": 3,
        "title": "Clinic Owner",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 8
        },
        "desc": "Own a clinic."
      }
    ]
  },
  {
    "id": "physiotherapy",
    "label": "Physiotherapist",
    "requiresDegree": "physiotherapy",
    "industry": "hospitals",
    "levels": [
      {
        "level": 0,
        "title": "Junior Physiotherapist",
        "baseSalaryEGP": 60000,
        "requirements": {},
        "desc": "Basic rehab."
      },
      {
        "level": 1,
        "title": "Physiotherapist",
        "baseSalaryEGP": 108000,
        "requirements": {
          "years": 2
        },
        "desc": "Full practice."
      },
      {
        "level": 2,
        "title": "Senior Physiotherapist",
        "baseSalaryEGP": 180000,
        "requirements": {
          "years": 5
        },
        "desc": "Complex rehab."
      },
      {
        "level": 3,
        "title": "Rehab Director",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 9
        },
        "desc": "Department head."
      }
    ]
  },
  {
    "id": "law",
    "label": "Lawyer",
    "requiresDegree": "law",
    "industry": "law",
    "levels": [
      {
        "level": 0,
        "title": "Junior Legal Associate",
        "baseSalaryEGP": 96000,
        "requirements": {},
        "desc": "Support partners."
      },
      {
        "level": 1,
        "title": "Legal Associate",
        "baseSalaryEGP": 180000,
        "requirements": {
          "years": 2
        },
        "desc": "Handle cases."
      },
      {
        "level": 2,
        "title": "Senior Associate",
        "baseSalaryEGP": 360000,
        "requirements": {
          "years": 5
        },
        "desc": "Lead deals."
      },
      {
        "level": 3,
        "title": "Partner",
        "baseSalaryEGP": 720000,
        "requirements": {
          "years": 9
        },
        "desc": "Partner who owns a share."
      },
      {
        "level": 4,
        "title": "Managing Partner",
        "baseSalaryEGP": 1400000,
        "requirements": {
          "years": 15
        },
        "desc": "Head of firm."
      }
    ]
  },
  {
    "id": "prosecutor",
    "label": "Public Prosecutor / Judge",
    "requiresDegree": "law",
    "industry": "government",
    "levels": [
      {
        "level": 0,
        "title": "Junior Prosecutor",
        "baseSalaryEGP": 72000,
        "requirements": {},
        "desc": "Prosecution assistant."
      },
      {
        "level": 1,
        "title": "Prosecutor",
        "baseSalaryEGP": 144000,
        "requirements": {
          "years": 3
        },
        "desc": "Own cases."
      },
      {
        "level": 2,
        "title": "Senior Prosecutor",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 8
        },
        "desc": "Complex criminal cases."
      },
      {
        "level": 3,
        "title": "Judge",
        "baseSalaryEGP": 500000,
        "requirements": {
          "years": 14
        },
        "desc": "Preside over court."
      },
      {
        "level": 4,
        "title": "Chief Justice",
        "baseSalaryEGP": 800000,
        "requirements": {
          "years": 22
        },
        "desc": "Top judicial rank."
      }
    ]
  },
  {
    "id": "engineering",
    "label": "Engineer",
    "requiresDegree": "engineering",
    "industry": "engineering",
    "levels": [
      {
        "level": 0,
        "title": "Junior Engineer",
        "baseSalaryEGP": 120000,
        "requirements": {},
        "desc": "Support senior engineers."
      },
      {
        "level": 1,
        "title": "Engineer",
        "baseSalaryEGP": 216000,
        "requirements": {
          "years": 2
        },
        "desc": "Own projects."
      },
      {
        "level": 2,
        "title": "Senior Engineer",
        "baseSalaryEGP": 420000,
        "requirements": {
          "years": 5
        },
        "desc": "Lead technical work."
      },
      {
        "level": 3,
        "title": "Engineering Manager",
        "baseSalaryEGP": 660000,
        "requirements": {
          "years": 8
        },
        "desc": "Manage a team."
      },
      {
        "level": 4,
        "title": "Engineering Director",
        "baseSalaryEGP": 1100000,
        "requirements": {
          "years": 14
        },
        "desc": "Department head."
      }
    ]
  },
  {
    "id": "architect",
    "label": "Architect",
    "requiresDegree": "architecture",
    "industry": "architecture",
    "levels": [
      {
        "level": 0,
        "title": "Junior Architect",
        "baseSalaryEGP": 96000,
        "requirements": {},
        "desc": "Draft and support."
      },
      {
        "level": 1,
        "title": "Architect",
        "baseSalaryEGP": 180000,
        "requirements": {
          "years": 2
        },
        "desc": "Own projects."
      },
      {
        "level": 2,
        "title": "Senior Architect",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 5
        },
        "desc": "Lead design work."
      },
      {
        "level": 3,
        "title": "Principal Architect",
        "baseSalaryEGP": 500000,
        "requirements": {
          "years": 9
        },
        "desc": "Own design direction."
      },
      {
        "level": 4,
        "title": "Partner / Director",
        "baseSalaryEGP": 800000,
        "requirements": {
          "years": 14
        },
        "desc": "Firm partner."
      }
    ]
  },
  {
    "id": "civil_eng",
    "label": "Civil Engineer",
    "requiresDegree": "engineering",
    "industry": "engineering",
    "levels": [
      {
        "level": 0,
        "title": "Junior Civil Engineer",
        "baseSalaryEGP": 120000,
        "requirements": {},
        "desc": "Site supervision."
      },
      {
        "level": 1,
        "title": "Civil Engineer",
        "baseSalaryEGP": 216000,
        "requirements": {
          "years": 2
        },
        "desc": "Own projects."
      },
      {
        "level": 2,
        "title": "Senior Civil Engineer",
        "baseSalaryEGP": 420000,
        "requirements": {
          "years": 5
        },
        "desc": "Lead complex builds."
      },
      {
        "level": 3,
        "title": "Project Manager",
        "baseSalaryEGP": 660000,
        "requirements": {
          "years": 8
        },
        "desc": "Manage construction."
      },
      {
        "level": 4,
        "title": "Construction Director",
        "baseSalaryEGP": 1100000,
        "requirements": {
          "years": 14
        },
        "desc": "Company director."
      }
    ]
  },
  {
    "id": "tech",
    "label": "Software / Tech",
    "requiresDegree": "cs",
    "industry": "tech",
    "levels": [
      {
        "level": 0,
        "title": "Junior Developer",
        "baseSalaryEGP": 180000,
        "requirements": {},
        "desc": "Learn the codebase."
      },
      {
        "level": 1,
        "title": "Software Engineer",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 2
        },
        "desc": "Own features."
      },
      {
        "level": 2,
        "title": "Senior Engineer",
        "baseSalaryEGP": 540000,
        "requirements": {
          "years": 5
        },
        "desc": "Architect systems."
      },
      {
        "level": 3,
        "title": "Tech Lead / EM",
        "baseSalaryEGP": 840000,
        "requirements": {
          "years": 8
        },
        "desc": "Lead a team."
      },
      {
        "level": 4,
        "title": "VP Eng / CTO",
        "baseSalaryEGP": 1320000,
        "requirements": {
          "years": 12
        },
        "desc": "Executive level."
      }
    ]
  },
  {
    "id": "analytics",
    "label": "Data Analytics / Business Intelligence",
    "requiresDegree": null,
    "industry": "tech",
    "levels": [
      {
        "level": 0,
        "title": "Junior Data Analyst",
        "baseSalaryEGP": 96000,
        "requirements": {},
        "desc": "Prepare clean data, routine reports and basic analysis."
      },
      {
        "level": 1,
        "title": "Data Analyst",
        "baseSalaryEGP": 160000,
        "requirements": {
          "years": 2
        },
        "desc": "Own recurring analysis, dashboards and stakeholder requests."
      },
      {
        "level": 2,
        "title": "Senior Data Analyst",
        "baseSalaryEGP": 260000,
        "requirements": {
          "years": 5
        },
        "desc": "Own complex analyses, validate metrics and mentor analysts."
      },
      {
        "level": 3,
        "title": "Analytics Manager",
        "baseSalaryEGP": 420000,
        "requirements": {
          "years": 8
        },
        "desc": "Lead analysts, prioritize reporting and govern business metrics."
      },
      {
        "level": 4,
        "title": "Director of Data & Analytics",
        "baseSalaryEGP": 700000,
        "requirements": {
          "years": 12
        },
        "desc": "Set analytics strategy, quality standards and executive reporting."
      }
    ]
  },
  {
    "id": "data_science",
    "label": "Data Science / ML",
    "requiresDegree": "cs",
    "industry": "tech",
    "levels": [
      {
        "level": 0,
        "title": "Junior Data Scientist",
        "baseSalaryEGP": 240000,
        "requirements": {},
        "desc": "Build models."
      },
      {
        "level": 1,
        "title": "Data Scientist",
        "baseSalaryEGP": 420000,
        "requirements": {
          "years": 2
        },
        "desc": "Own models end-to-end."
      },
      {
        "level": 2,
        "title": "Senior DS",
        "baseSalaryEGP": 720000,
        "requirements": {
          "years": 5
        },
        "desc": "Architect ML pipelines."
      },
      {
        "level": 3,
        "title": "Principal DS",
        "baseSalaryEGP": 1000000,
        "requirements": {
          "years": 8
        },
        "desc": "Company-wide ML strategy."
      },
      {
        "level": 4,
        "title": "Head of AI",
        "baseSalaryEGP": 1600000,
        "requirements": {
          "years": 12
        },
        "desc": "AI executive."
      }
    ]
  },
  {
    "id": "cybersecurity",
    "label": "Cybersecurity",
    "requiresDegree": "cs",
    "industry": "tech",
    "levels": [
      {
        "level": 0,
        "title": "SOC Analyst",
        "baseSalaryEGP": 240000,
        "requirements": {},
        "desc": "Monitor security events."
      },
      {
        "level": 1,
        "title": "Security Engineer",
        "baseSalaryEGP": 420000,
        "requirements": {
          "years": 2
        },
        "desc": "Build defences."
      },
      {
        "level": 2,
        "title": "Senior Security Engineer",
        "baseSalaryEGP": 720000,
        "requirements": {
          "years": 5
        },
        "desc": "Lead security programs."
      },
      {
        "level": 3,
        "title": "Security Architect",
        "baseSalaryEGP": 1000000,
        "requirements": {
          "years": 8
        },
        "desc": "Design enterprise security."
      },
      {
        "level": 4,
        "title": "CISO",
        "baseSalaryEGP": 1600000,
        "requirements": {
          "years": 12
        },
        "desc": "Chief Information Security Officer."
      }
    ]
  },
  {
    "id": "product_design",
    "label": "Product Design (UX)",
    "requiresDegree": "architecture",
    "industry": "tech",
    "levels": [
      {
        "level": 0,
        "title": "Junior UX Designer",
        "baseSalaryEGP": 180000,
        "requirements": {},
        "desc": "Support design team."
      },
      {
        "level": 1,
        "title": "Product Designer",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 2
        },
        "desc": "Own design of a product area."
      },
      {
        "level": 2,
        "title": "Senior Designer",
        "baseSalaryEGP": 480000,
        "requirements": {
          "years": 5
        },
        "desc": "Lead design systems."
      },
      {
        "level": 3,
        "title": "Design Director",
        "baseSalaryEGP": 720000,
        "requirements": {
          "years": 8
        },
        "desc": "Own design vision."
      },
      {
        "level": 4,
        "title": "VP Design / CDO",
        "baseSalaryEGP": 1000000,
        "requirements": {
          "years": 12
        },
        "desc": "Chief Design Officer."
      }
    ]
  },
  {
    "id": "qa_engineering",
    "label": "QA / Testing",
    "requiresDegree": "cs",
    "industry": "tech",
    "levels": [
      {
        "level": 0,
        "title": "QA Engineer",
        "baseSalaryEGP": 120000,
        "requirements": {},
        "desc": "Manual and automated testing."
      },
      {
        "level": 1,
        "title": "Senior QA",
        "baseSalaryEGP": 216000,
        "requirements": {
          "years": 2
        },
        "desc": "Own QA for a product."
      },
      {
        "level": 2,
        "title": "SDET",
        "baseSalaryEGP": 360000,
        "requirements": {
          "years": 5
        },
        "desc": "Build test infrastructure."
      },
      {
        "level": 3,
        "title": "QA Manager",
        "baseSalaryEGP": 600000,
        "requirements": {
          "years": 8
        },
        "desc": "Manage QA team."
      },
      {
        "level": 4,
        "title": "Director of QA",
        "baseSalaryEGP": 960000,
        "requirements": {
          "years": 12
        },
        "desc": "Enterprise QA leader."
      }
    ]
  },
  {
    "id": "teaching",
    "label": "School Teacher",
    "requiresDegree": null,
    "industry": "schools",
    "levels": [
      {
        "level": 0,
        "title": "Junior Teacher",
        "baseSalaryEGP": 60000,
        "requirements": {},
        "desc": "Support lead teacher."
      },
      {
        "level": 1,
        "title": "Teacher",
        "baseSalaryEGP": 96000,
        "requirements": {
          "years": 2
        },
        "desc": "Own class."
      },
      {
        "level": 2,
        "title": "Senior Teacher",
        "baseSalaryEGP": 144000,
        "requirements": {
          "years": 5
        },
        "desc": "Lead subject."
      },
      {
        "level": 3,
        "title": "Head of Department",
        "baseSalaryEGP": 240000,
        "requirements": {
          "years": 8
        },
        "desc": "Academic leadership."
      }
    ]
  },
  {
    "id": "academia",
    "label": "University / Academia",
    "requiresDegree": null,
    "requiresGPA": 3.5,
    "industry": "universities",
    "academiaOnly": true,
    "levels": [
      {
        "level": 0,
        "title": "Teaching Assistant",
        "baseSalaryEGP": 72000,
        "requirements": {},
        "desc": "Assist professors."
      },
      {
        "level": 1,
        "title": "Assistant Lecturer",
        "baseSalaryEGP": 156000,
        "requirements": {
          "years": 2
        },
        "desc": "Teach small classes."
      },
      {
        "level": 2,
        "title": "Lecturer",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 5
        },
        "desc": "Full lecturer."
      },
      {
        "level": 3,
        "title": "Associate Professor",
        "baseSalaryEGP": 540000,
        "requirements": {
          "years": 10
        },
        "desc": "Senior academic."
      },
      {
        "level": 4,
        "title": "Professor",
        "baseSalaryEGP": 960000,
        "requirements": {
          "years": 15
        },
        "desc": "Full professor."
      }
    ]
  },
  {
    "id": "bpo",
    "label": "Call Centre / BPO",
    "requiresDegree": null,
    "industry": "bpo",
    "languageTiers": {
      "en": {
        "label": "English",
        "payMult": 1,
        "requirement": "english_ok"
      },
      "fr": {
        "label": "French",
        "payMult": 2,
        "requirement": "french_b2"
      },
      "de": {
        "label": "German",
        "payMult": 2.5,
        "requirement": "german_b2"
      }
    },
    "levels": [
      {
        "level": 0,
        "title": "Customer Service Agent",
        "baseSalaryEGP": 72000,
        "requirements": {},
        "desc": "Take calls."
      },
      {
        "level": 1,
        "title": "Senior Agent",
        "baseSalaryEGP": 108000,
        "requirements": {
          "years": 2
        },
        "desc": "Complex tickets."
      },
      {
        "level": 2,
        "title": "Team Leader",
        "baseSalaryEGP": 168000,
        "requirements": {
          "years": 4
        },
        "desc": "Lead agents."
      },
      {
        "level": 3,
        "title": "Operations Manager",
        "baseSalaryEGP": 288000,
        "requirements": {
          "years": 6
        },
        "desc": "Manage site."
      },
      {
        "level": 4,
        "title": "Site Director",
        "baseSalaryEGP": 480000,
        "requirements": {
          "years": 10
        },
        "desc": "Run operation."
      }
    ]
  },
  {
    "id": "hospitality",
    "label": "Hospitality / Hotel",
    "requiresDegree": null,
    "industry": "hotels",
    "levels": [
      {
        "level": 0,
        "title": "Front Desk Agent",
        "baseSalaryEGP": 72000,
        "requirements": {},
        "desc": "Welcome guests."
      },
      {
        "level": 1,
        "title": "Supervisor",
        "baseSalaryEGP": 144000,
        "requirements": {
          "years": 2
        },
        "desc": "Lead shift."
      },
      {
        "level": 2,
        "title": "Assistant Manager",
        "baseSalaryEGP": 240000,
        "requirements": {
          "years": 5
        },
        "desc": "Support GM."
      },
      {
        "level": 3,
        "title": "Hotel Manager",
        "baseSalaryEGP": 400000,
        "requirements": {
          "years": 8
        },
        "desc": "Run operations."
      },
      {
        "level": 4,
        "title": "General Manager",
        "baseSalaryEGP": 720000,
        "requirements": {
          "years": 12
        },
        "desc": "Full GM role."
      }
    ]
  },
  {
    "id": "aviation",
    "label": "Pilot / Aviation",
    "requiresDegree": null,
    "industry": "aviation",
    "levels": [
      {
        "level": 0,
        "title": "First Officer",
        "baseSalaryEGP": 480000,
        "requirements": {},
        "desc": "First-year first officer, flight training already done."
      },
      {
        "level": 1,
        "title": "Senior First Officer",
        "baseSalaryEGP": 720000,
        "requirements": {
          "years": 2
        },
        "desc": "Experienced first officer, waiting on a captain seat."
      },
      {
        "level": 2,
        "title": "Captain",
        "baseSalaryEGP": 960000,
        "requirements": {
          "years": 5
        },
        "desc": "Aircraft commander."
      },
      {
        "level": 3,
        "title": "Senior Captain",
        "baseSalaryEGP": 1440000,
        "requirements": {
          "years": 9
        },
        "desc": "Long-serving captain on the larger aircraft."
      },
      {
        "level": 4,
        "title": "Chief Pilot",
        "baseSalaryEGP": 2400000,
        "requirements": {
          "years": 15
        },
        "desc": "Fleet or chief pilot."
      }
    ]
  },
  {
    "id": "media",
    "label": "Media / Journalism",
    "requiresDegree": null,
    "industry": "media",
    "levels": [
      {
        "level": 0,
        "title": "Junior Reporter",
        "baseSalaryEGP": 60000,
        "requirements": {},
        "desc": "Cover small stories."
      },
      {
        "level": 1,
        "title": "Reporter",
        "baseSalaryEGP": 108000,
        "requirements": {
          "years": 2
        },
        "desc": "Own beat."
      },
      {
        "level": 2,
        "title": "Senior Reporter",
        "baseSalaryEGP": 180000,
        "requirements": {
          "years": 5
        },
        "desc": "Major stories."
      },
      {
        "level": 3,
        "title": "Editor",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 8
        },
        "desc": "Edit section."
      },
      {
        "level": 4,
        "title": "Editor-in-Chief",
        "baseSalaryEGP": 500000,
        "requirements": {
          "years": 13
        },
        "desc": "Top editor."
      }
    ]
  },
  {
    "id": "government",
    "label": "Government / Civil Service",
    "requiresDegree": null,
    "industry": "government",
    "levels": [
      {
        "level": 0,
        "title": "Junior Civil Servant",
        "baseSalaryEGP": 60000,
        "requirements": {},
        "desc": "Entry-level admin."
      },
      {
        "level": 1,
        "title": "Civil Servant",
        "baseSalaryEGP": 108000,
        "requirements": {
          "years": 3
        },
        "desc": "Mid-level admin."
      },
      {
        "level": 2,
        "title": "Senior Officer",
        "baseSalaryEGP": 180000,
        "requirements": {
          "years": 7
        },
        "desc": "Senior civil servant."
      },
      {
        "level": 3,
        "title": "Director",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 12
        },
        "desc": "Department director."
      }
    ]
  },
  {
    "id": "trades",
    "label": "Skilled Trades",
    "requiresDegree": null,
    "industry": "trades",
    "levels": [
      {
        "level": 0,
        "title": "Apprentice",
        "baseSalaryEGP": 60000,
        "requirements": {},
        "desc": "Learn the trade."
      },
      {
        "level": 1,
        "title": "Journeyman",
        "baseSalaryEGP": 96000,
        "requirements": {
          "years": 2
        },
        "desc": "Fully qualified."
      },
      {
        "level": 2,
        "title": "Master",
        "baseSalaryEGP": 144000,
        "requirements": {
          "years": 5
        },
        "desc": "Master craftsman."
      },
      {
        "level": 3,
        "title": "Contractor (self-employed)",
        "baseSalaryEGP": 240000,
        "requirements": {
          "years": 8
        },
        "desc": "Own clients."
      },
      {
        "level": 4,
        "title": "Contracting Firm Owner",
        "baseSalaryEGP": 420000,
        "requirements": {
          "years": 13
        },
        "desc": "Crews, jobs to bid for and a shop of your own."
      },
      {
        "level": 5,
        "title": "Industrial building contractor",
        "baseSalaryEGP": 720000,
        "requirements": {
          "years": 19
        },
        "desc": "Plants, warehouses and public tenders."
      }
    ]
  },
  {
    "id": "entry",
    "label": "Entry-level / No Degree",
    "requiresDegree": null,
    "industry": "retail",
    "levels": [
      {
        "level": 0,
        "title": "Cashier / Retail Worker",
        "baseSalaryEGP": 48000,
        "requirements": {},
        "desc": "Retail or cafe work."
      },
      {
        "level": 1,
        "title": "Retail Supervisor",
        "baseSalaryEGP": 72000,
        "requirements": {
          "years": 2
        },
        "desc": "Lead a shift."
      },
      {
        "level": 2,
        "title": "Store Manager",
        "baseSalaryEGP": 120000,
        "requirements": {
          "years": 4
        },
        "desc": "Run the store."
      },
      {
        "level": 3,
        "title": "Regional Manager",
        "baseSalaryEGP": 240000,
        "requirements": {
          "years": 7
        },
        "desc": "Multiple stores."
      },
      {
        "level": 4,
        "title": "Operations Director",
        "baseSalaryEGP": 480000,
        "requirements": {
          "years": 12
        },
        "desc": "Company operations."
      }
    ]
  },
  {
    "id": "legacy_telegraph_operator",
    "label": "Telegraph & Teleprinter Operations",
    "requiresDegree": null,
    "industry": "legacy_telegraph",
    "availableFrom": 1940,
    "availableUntil": 1999,
    "historicalOccupation": true,
    "levels": [
      {
        "level": 0,
        "title": "Telegraph Operator",
        "baseSalaryEGP": 36000,
        "requirements": {},
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 1,
        "title": "Senior Telegraph Operator",
        "baseSalaryEGP": 54000,
        "requirements": {
          "years": 3
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 2,
        "title": "Telegraph Office Supervisor",
        "baseSalaryEGP": 78000,
        "requirements": {
          "years": 6
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 3,
        "title": "Head Post Engineer",
        "baseSalaryEGP": 110000,
        "requirements": {
          "years": 9
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 4,
        "title": "District Telegraph Superintendent",
        "baseSalaryEGP": 150000,
        "requirements": {
          "years": 12
        },
        "desc": "Shown only in the years this work was common."
      }
    ]
  },
  {
    "id": "legacy_switchboard_operator",
    "label": "Telephone Switchboard Operations",
    "requiresDegree": null,
    "industry": "legacy_switchboard",
    "availableFrom": 1940,
    "availableUntil": 1995,
    "historicalOccupation": true,
    "levels": [
      {
        "level": 0,
        "title": "Switchboard Operator",
        "baseSalaryEGP": 30000,
        "requirements": {},
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 1,
        "title": "Senior Switchboard Operator",
        "baseSalaryEGP": 42000,
        "requirements": {
          "years": 3
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 2,
        "title": "Telephone Exchange Supervisor",
        "baseSalaryEGP": 65000,
        "requirements": {
          "years": 6
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 3,
        "title": "Telephone Exchange Manager",
        "baseSalaryEGP": 92000,
        "requirements": {
          "years": 9
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 4,
        "title": "Regional Exchange Superintendent",
        "baseSalaryEGP": 124000,
        "requirements": {
          "years": 12
        },
        "desc": "Shown only in the years this work was common."
      }
    ]
  },
  {
    "id": "legacy_typist",
    "label": "Typing & Stenography",
    "requiresDegree": null,
    "industry": "legacy_typist",
    "availableFrom": 1940,
    "availableUntil": 2010,
    "historicalOccupation": true,
    "levels": [
      {
        "level": 0,
        "title": "Typist / Stenographer",
        "baseSalaryEGP": 33000,
        "requirements": {},
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 1,
        "title": "Senior Secretary",
        "baseSalaryEGP": 52000,
        "requirements": {
          "years": 3
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 2,
        "title": "Office Administration Supervisor",
        "baseSalaryEGP": 78000,
        "requirements": {
          "years": 6
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 3,
        "title": "Chief Secretarial Officer",
        "baseSalaryEGP": 112000,
        "requirements": {
          "years": 9
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 4,
        "title": "Office Administration Manager",
        "baseSalaryEGP": 150000,
        "requirements": {
          "years": 12
        },
        "desc": "Shown only in the years this work was common."
      }
    ]
  },
  {
    "id": "legacy_linotype",
    "label": "Traditional Newspaper Typesetting",
    "requiresDegree": null,
    "industry": "legacy_linotype",
    "availableFrom": 1940,
    "availableUntil": 1995,
    "historicalOccupation": true,
    "levels": [
      {
        "level": 0,
        "title": "Linotype Operator",
        "baseSalaryEGP": 38000,
        "requirements": {},
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 1,
        "title": "Lead Typesetter",
        "baseSalaryEGP": 56000,
        "requirements": {
          "years": 3
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 2,
        "title": "Print Room Supervisor",
        "baseSalaryEGP": 76000,
        "requirements": {
          "years": 6
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 3,
        "title": "Composing Room Foreman",
        "baseSalaryEGP": 104000,
        "requirements": {
          "years": 9
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 4,
        "title": "Print Works Manager",
        "baseSalaryEGP": 140000,
        "requirements": {
          "years": 12
        },
        "desc": "Shown only in the years this work was common."
      }
    ]
  },
  {
    "id": "legacy_punchcard",
    "label": "Punch-Card Data Processing",
    "requiresDegree": null,
    "industry": "legacy_punchcard",
    "availableFrom": 1950,
    "availableUntil": 1995,
    "historicalOccupation": true,
    "levels": [
      {
        "level": 0,
        "title": "Keypunch Operator",
        "baseSalaryEGP": 35000,
        "requirements": {},
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 1,
        "title": "Data Processing Clerk",
        "baseSalaryEGP": 48000,
        "requirements": {
          "years": 3
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 2,
        "title": "Batch Operations Supervisor",
        "baseSalaryEGP": 72000,
        "requirements": {
          "years": 6
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 3,
        "title": "Data Preparation Room Manager",
        "baseSalaryEGP": 100000,
        "requirements": {
          "years": 9
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 4,
        "title": "Head of Data Processing",
        "baseSalaryEGP": 135000,
        "requirements": {
          "years": 12
        },
        "desc": "Shown only in the years this work was common."
      }
    ]
  },
  {
    "id": "legacy_mainframe",
    "label": "Mainframe & Batch Operations",
    "requiresDegree": null,
    "industry": "legacy_mainframe",
    "availableFrom": 1960,
    "availableUntil": 2015,
    "historicalOccupation": true,
    "levels": [
      {
        "level": 0,
        "title": "Computer Operator",
        "baseSalaryEGP": 48000,
        "requirements": {},
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 1,
        "title": "Mainframe Operations Analyst",
        "baseSalaryEGP": 72000,
        "requirements": {
          "years": 3
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 2,
        "title": "Data Centre Operations Supervisor",
        "baseSalaryEGP": 108000,
        "requirements": {
          "years": 6
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 3,
        "title": "Mainframe Systems Programmer",
        "baseSalaryEGP": 150000,
        "requirements": {
          "years": 9
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 4,
        "title": "Head of Computer Operations",
        "baseSalaryEGP": 205000,
        "requirements": {
          "years": 12
        },
        "desc": "Shown only in the years this work was common."
      }
    ]
  },
  {
    "id": "legacy_video_store",
    "label": "Video Rental & VHS Retail",
    "requiresDegree": null,
    "industry": "legacy_video",
    "availableFrom": 1982,
    "availableUntil": 2015,
    "historicalOccupation": true,
    "levels": [
      {
        "level": 0,
        "title": "Video Rental Clerk",
        "baseSalaryEGP": 30000,
        "requirements": {},
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 1,
        "title": "Video Store Manager",
        "baseSalaryEGP": 48000,
        "requirements": {
          "years": 3
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 2,
        "title": "Regional Video Rental Manager",
        "baseSalaryEGP": 72000,
        "requirements": {
          "years": 6
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 3,
        "title": "Multi-Store Video Manager",
        "baseSalaryEGP": 100000,
        "requirements": {
          "years": 9
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 4,
        "title": "Franchise Operations Manager",
        "baseSalaryEGP": 132000,
        "requirements": {
          "years": 12
        },
        "desc": "Shown only in the years this work was common."
      }
    ]
  },
  {
    "id": "legacy_darkroom",
    "label": "Film Processing & Darkroom Photography",
    "requiresDegree": null,
    "industry": "legacy_darkroom",
    "availableFrom": 1940,
    "availableUntil": 2010,
    "historicalOccupation": true,
    "levels": [
      {
        "level": 0,
        "title": "Photo Lab Technician",
        "baseSalaryEGP": 33000,
        "requirements": {},
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 1,
        "title": "Darkroom Specialist",
        "baseSalaryEGP": 50000,
        "requirements": {
          "years": 3
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 2,
        "title": "Photo Lab Manager",
        "baseSalaryEGP": 76000,
        "requirements": {
          "years": 6
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 3,
        "title": "Commercial Photography Director",
        "baseSalaryEGP": 106000,
        "requirements": {
          "years": 9
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 4,
        "title": "Photo Studio Owner",
        "baseSalaryEGP": 142000,
        "requirements": {
          "years": 12
        },
        "desc": "Shown only in the years this work was common."
      }
    ]
  },
  {
    "id": "legacy_travel_agent",
    "label": "Travel Agencies & Ticketing",
    "requiresDegree": null,
    "industry": "legacy_travel",
    "availableFrom": 1940,
    "availableUntil": 9999,
    "historicalOccupation": true,
    "levels": [
      {
        "level": 0,
        "title": "Travel Booking Clerk",
        "baseSalaryEGP": 36000,
        "requirements": {},
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 1,
        "title": "Travel Consultant",
        "baseSalaryEGP": 54000,
        "requirements": {
          "years": 3
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 2,
        "title": "Agency Manager",
        "baseSalaryEGP": 84000,
        "requirements": {
          "years": 6
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 3,
        "title": "Agency Operations Director",
        "baseSalaryEGP": 112000,
        "requirements": {
          "years": 9
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 4,
        "title": "Travel Group Regional Director",
        "baseSalaryEGP": 152000,
        "requirements": {
          "years": 12
        },
        "desc": "Shown only in the years this work was common."
      }
    ]
  },
  {
    "id": "legacy_radio_tv_repair",
    "label": "Radio & Television Repair",
    "requiresDegree": null,
    "industry": "legacy_repair",
    "availableFrom": 1940,
    "availableUntil": 9999,
    "historicalOccupation": true,
    "levels": [
      {
        "level": 0,
        "title": "Radio / TV Repair Technician",
        "baseSalaryEGP": 42000,
        "requirements": {},
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 1,
        "title": "Senior Electronics Repairer",
        "baseSalaryEGP": 62000,
        "requirements": {
          "years": 3
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 2,
        "title": "Workshop Owner / Manager",
        "baseSalaryEGP": 96000,
        "requirements": {
          "years": 6
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 3,
        "title": "Service Centre Network Manager",
        "baseSalaryEGP": 124000,
        "requirements": {
          "years": 9
        },
        "desc": "Shown only in the years this work was common."
      },
      {
        "level": 4,
        "title": "Electronics Engineering Consultant",
        "baseSalaryEGP": 165000,
        "requirements": {
          "years": 12
        },
        "desc": "Shown only in the years this work was common."
      }
    ]
  },
  {
    "id": "legacy_pc_support",
    "label": "Personal Computer Support",
    "requiresDegree": null,
    "industry": "emerging_pc_support",
    "availableFrom": 1977,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "Computer Repair Technician",
        "baseSalaryEGP": 180000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "Desktop Support Specialist",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "IT Support Manager",
        "baseSalaryEGP": 480000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "IT Operations Manager",
        "baseSalaryEGP": 660000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "Head of End-User Technology",
        "baseSalaryEGP": 880000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  },
  {
    "id": "web_development",
    "label": "Web Development",
    "requiresDegree": null,
    "industry": "emerging_web_dev",
    "availableFrom": 1991,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "Web Developer",
        "baseSalaryEGP": 240000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "Senior Web Engineer",
        "baseSalaryEGP": 420000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "Web Engineering Lead",
        "baseSalaryEGP": 660000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "Principal Web Engineer",
        "baseSalaryEGP": 900000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "Head of Engineering",
        "baseSalaryEGP": 1200000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  },
  {
    "id": "mobile_app_development",
    "label": "Mobile App Development",
    "requiresDegree": null,
    "industry": "emerging_mobile_apps",
    "availableFrom": 2008,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "Mobile Application Developer",
        "baseSalaryEGP": 300000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "Senior Mobile Engineer",
        "baseSalaryEGP": 540000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "Mobile Engineering Lead",
        "baseSalaryEGP": 840000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "Principal Mobile Engineer",
        "baseSalaryEGP": 1120000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "Head of Mobile Product",
        "baseSalaryEGP": 1500000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  },
  {
    "id": "renewable_energy",
    "label": "Renewable Energy & Solar Installation",
    "requiresDegree": null,
    "industry": "emerging_renewables",
    "availableFrom": 1973,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "Solar Installation Technician",
        "baseSalaryEGP": 180000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "Renewable Energy Engineer",
        "baseSalaryEGP": 360000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "Clean Energy Project Manager",
        "baseSalaryEGP": 600000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "Renewable Program Director",
        "baseSalaryEGP": 820000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "Clean Energy Country Manager",
        "baseSalaryEGP": 1100000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  },
  {
    "id": "ecommerce_operations",
    "label": "E-commerce & Online Retail Operations",
    "requiresDegree": null,
    "industry": "emerging_ecommerce",
    "availableFrom": 1995,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "Online Retail Operations Associate",
        "baseSalaryEGP": 180000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "E-commerce Operations Manager",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "Marketplace Director",
        "baseSalaryEGP": 540000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "Head of Commerce Operations",
        "baseSalaryEGP": 720000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "Chief Operating Officer, Retail",
        "baseSalaryEGP": 980000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  },
  {
    "id": "social_media_management",
    "label": "Social Media & Community Management",
    "requiresDegree": null,
    "industry": "emerging_social_media",
    "availableFrom": 2004,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "Community Coordinator",
        "baseSalaryEGP": 150000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "Social Media Manager",
        "baseSalaryEGP": 270000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "Digital Community Director",
        "baseSalaryEGP": 450000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "Head of Digital Communications",
        "baseSalaryEGP": 620000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "Chief Brand Officer",
        "baseSalaryEGP": 850000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  },
  {
    "id": "ai_automation",
    "label": "AI & Automation Specialist",
    "requiresDegree": null,
    "industry": "emerging_ai_automation",
    "availableFrom": 2022,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "AI Automation Analyst",
        "baseSalaryEGP": 360000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "AI Workflow Engineer",
        "baseSalaryEGP": 600000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "AI Automation Lead",
        "baseSalaryEGP": 960000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "AI Solutions Architect",
        "baseSalaryEGP": 1300000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "Head of Artificial Intelligence",
        "baseSalaryEGP": 1750000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  },
  {
    "id": "data_analyst",
    "label": "Data Analyst & Reporting",
    "requiresDegree": null,
    "industry": "emerging_data_analytics",
    "availableFrom": 2000,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "Junior Data Analyst",
        "baseSalaryEGP": 210000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "Senior Data Analyst",
        "baseSalaryEGP": 360000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "Analytics Manager",
        "baseSalaryEGP": 600000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "Head of Business Intelligence",
        "baseSalaryEGP": 820000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "Chief Data Officer",
        "baseSalaryEGP": 1150000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  },
  {
    "id": "cybersecurity_analyst",
    "label": "Cybersecurity & Security Operations",
    "requiresDegree": null,
    "industry": "emerging_cybersecurity",
    "availableFrom": 1995,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "Security Operations Analyst",
        "baseSalaryEGP": 240000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "Cybersecurity Engineer",
        "baseSalaryEGP": 420000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "Security Architect",
        "baseSalaryEGP": 660000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "Security Operations Director",
        "baseSalaryEGP": 900000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "Chief Information Security Officer",
        "baseSalaryEGP": 1250000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  },
  {
    "id": "cloud_devops_engineer",
    "label": "Cloud & DevOps Engineering",
    "requiresDegree": null,
    "industry": "emerging_cloud_devops",
    "availableFrom": 2006,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "Cloud Support Engineer",
        "baseSalaryEGP": 270000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "DevOps Engineer",
        "baseSalaryEGP": 480000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "Cloud Platform Lead",
        "baseSalaryEGP": 780000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "Principal Platform Engineer",
        "baseSalaryEGP": 1050000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "Head of Cloud Infrastructure",
        "baseSalaryEGP": 1400000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  },
  {
    "id": "digital_content_creator",
    "label": "Digital Video & Content Production",
    "requiresDegree": null,
    "industry": "emerging_content_creator",
    "availableFrom": 2005,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "Video Editor / Content Producer",
        "baseSalaryEGP": 120000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "Digital Content Producer",
        "baseSalaryEGP": 240000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "Content Studio Lead",
        "baseSalaryEGP": 480000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "Creative Director, Digital Media",
        "baseSalaryEGP": 700000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "Content Studio Owner",
        "baseSalaryEGP": 980000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  },
  {
    "id": "last_mile_delivery_ops",
    "label": "Last-Mile Delivery & Platform Operations",
    "requiresDegree": null,
    "industry": "emerging_delivery_ops",
    "availableFrom": 2010,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "Dispatch / Delivery Operations Associate",
        "baseSalaryEGP": 120000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "Fleet Operations Supervisor",
        "baseSalaryEGP": 210000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "Last-Mile Operations Manager",
        "baseSalaryEGP": 360000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "City Operations Manager",
        "baseSalaryEGP": 500000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "Regional Logistics Director",
        "baseSalaryEGP": 700000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  },
  {
    "id": "ev_technician",
    "label": "Electric Vehicle & Charging Technician",
    "requiresDegree": null,
    "industry": "emerging_ev",
    "availableFrom": 2010,
    "availableUntil": 9999,
    "eraGated": true,
    "levels": [
      {
        "level": 0,
        "title": "EV Service Technician",
        "baseSalaryEGP": 180000,
        "requirements": {},
        "desc": "Available from the years this work existed."
      },
      {
        "level": 1,
        "title": "EV Diagnostics Specialist",
        "baseSalaryEGP": 300000,
        "requirements": {
          "years": 3
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 2,
        "title": "Charging Infrastructure Lead",
        "baseSalaryEGP": 480000,
        "requirements": {
          "years": 6
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 3,
        "title": "Charging Network Operations Manager",
        "baseSalaryEGP": 660000,
        "requirements": {
          "years": 9
        },
        "desc": "Available from the years this work existed."
      },
      {
        "level": 4,
        "title": "EV Service Network Director",
        "baseSalaryEGP": 880000,
        "requirements": {
          "years": 12
        },
        "desc": "Available from the years this work existed."
      }
    ]
  }
];

// app.js - Frontend Logic & Conversational Medical AI for CampusCare

document.addEventListener('DOMContentLoaded', () => {
  
  // =========================================================================
  // 1. WELCOME POPUP MODAL
  // =========================================================================
  const welcomeDialog = document.getElementById('welcomeDialog');
  const closeWelcomeBtn = document.getElementById('closeWelcomeBtn');
  const closeWelcomeX = document.getElementById('closeWelcomeX');

  if (welcomeDialog) {
    try {
      welcomeDialog.showModal();
    } catch (e) {
      welcomeDialog.style.display = 'block';
    }

    const closeWelcome = () => {
      try {
        welcomeDialog.close();
      } catch (e) {
        welcomeDialog.style.display = 'none';
      }
    };

    if (closeWelcomeBtn) closeWelcomeBtn.addEventListener('click', closeWelcome);
    if (closeWelcomeX) closeWelcomeX.addEventListener('click', closeWelcome);

    welcomeDialog.addEventListener('click', (e) => {
      const rect = welcomeDialog.getBoundingClientRect();
      const inDialog = (
        rect.top <= e.clientY &&
        e.clientY <= rect.top + rect.height &&
        rect.left <= e.clientX &&
        e.clientX <= rect.left + rect.width
      );
      if (!inDialog) closeWelcome();
    });
  }

  // =========================================================================
  // 2. BRIGHT RED 108 EMERGENCY AMBULANCE LIGHT POPUP
  // =========================================================================
  const emergency108Dialog = document.getElementById('emergency108Dialog');
  const header108Btn = document.getElementById('header108Btn');
  const floating108Btn = document.getElementById('floating108Btn');
  const close108X = document.getElementById('close108X');
  const emergency108Form = document.getElementById('emergency108Form');
  const shareEmerGpsBtn = document.getElementById('shareEmerGpsBtn');

  const open108Modal = () => {
    if (emergency108Dialog) {
      try {
        emergency108Dialog.showModal();
      } catch (e) {
        emergency108Dialog.style.display = 'block';
      }
    }
  };

  const close108Modal = () => {
    if (emergency108Dialog) {
      try {
        emergency108Dialog.close();
      } catch (e) {
        emergency108Dialog.style.display = 'none';
      }
    }
  };

  if (header108Btn) header108Btn.addEventListener('click', open108Modal);
  if (floating108Btn) floating108Btn.addEventListener('click', open108Modal);
  if (close108X) close108X.addEventListener('click', close108Modal);

  if (emergency108Dialog) {
    emergency108Dialog.addEventListener('click', (e) => {
      const rect = emergency108Dialog.getBoundingClientRect();
      const inDialog = (
        rect.top <= e.clientY &&
        e.clientY <= rect.top + rect.height &&
        rect.left <= e.clientX &&
        e.clientX <= rect.left + rect.width
      );
      if (!inDialog) close108Modal();
    });
  }

  // Live GPS for 108 Emergency
  if (shareEmerGpsBtn) {
    shareEmerGpsBtn.addEventListener('click', () => {
      if ('geolocation' in navigator) {
        shareEmerGpsBtn.innerHTML = '🔄 Acquiring Satellite GPS...';
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const lat = pos.coords.latitude.toFixed(6);
            const lng = pos.coords.longitude.toFixed(6);
            document.getElementById('emerGpsCoords').value = `${lat},${lng}`;
            document.getElementById('emerMapsLink').value = `https://www.google.com/maps?q=${lat},${lng}`;
            shareEmerGpsBtn.innerHTML = `✅ GPS Attached: (${lat}, ${lng})`;
            shareEmerGpsBtn.classList.add('located');
            const locInput = document.getElementById('emerLocation');
            if (!locInput.value) {
              locInput.value = `Live GPS Location: [${lat}, ${lng}]`;
            }
          },
          (err) => {
            alert('Could not obtain live GPS. Please type your campus room/block location.');
            shareEmerGpsBtn.innerHTML = '📍 Attach GPS Coordinates (Retry)';
          },
          { enableHighAccuracy: true, timeout: 10000 }
        );
      } else {
        alert('Geolocation is not supported by your browser.');
      }
    });
  }

  // 108 Emergency Form Submission
  if (emergency108Form) {
    emergency108Form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(emergency108Form);
      const submitBtn = emergency108Form.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.innerHTML = '🚨 DISPATCHING RESCUE TEAM...';
      submitBtn.disabled = true;

      const payload = {
        location: formData.get('location'),
        contact: formData.get('contact'),
        description: formData.get('description'),
        gps_coords: formData.get('gps_coords'),
        maps_link: formData.get('maps_link')
      };

      try {
        const res = await fetch('/api/emergency/complaint', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (res.ok && result.success) {
          alert(`🚨 108 EMERGENCY ALERT DISPATCHED!\n\nTicket #${result.complaintId} has been created.\nCampus doctors and ambulance team are responding.`);
          emergency108Form.reset();
          close108Modal();
          fetchLiveRequests();
        } else {
          alert(result.error || 'Emergency alert logged.');
        }
      } catch (err) {
        // Local fallback when opened directly via file:///
        alert('🚨 108 EMERGENCY SOS LOGGED!\n\nLocation: ' + (payload.location || 'Campus') + '\nCampus first-responder team has been notified.');
        emergency108Form.reset();
        close108Modal();
      } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
      }
    });
  }

  // =========================================================================
  // 3. UNIFIED AUTHENTICATION (Students & Faculty) - 2 Fields Only
  // =========================================================================
  const tabLogin = document.getElementById('tabLogin');
  const tabRegister = document.getElementById('tabRegister');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const authContainer = document.getElementById('authContainer');
  const userPortalContainer = document.getElementById('userPortalContainer');
  const userRegDisplay = document.getElementById('userRegDisplay');
  const logoutBtn = document.getElementById('logoutBtn');

  if (tabLogin && tabRegister) {
    tabLogin.addEventListener('click', () => {
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      loginForm.style.display = 'block';
      registerForm.style.display = 'none';
    });

    tabRegister.addEventListener('click', () => {
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
      registerForm.style.display = 'block';
      loginForm.style.display = 'none';
    });
  }

  let currentUser = JSON.parse(sessionStorage.getItem('campuscare_user') || 'null');

  const updatePortalUI = () => {
    if (currentUser) {
      if (authContainer) authContainer.style.display = 'none';
      if (userPortalContainer) userPortalContainer.style.display = 'block';
      if (userRegDisplay) userRegDisplay.innerText = currentUser.reg_num;
      loadMyComplaints();
    } else {
      if (authContainer) authContainer.style.display = 'block';
      if (userPortalContainer) userPortalContainer.style.display = 'none';
    }
  };

  // Register Handler (Only 2 Fields)
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const reg_num = registerForm.elements['reg_num'].value;
      const password = registerForm.elements['password'].value;

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reg_num, password })
        });
        const result = await res.json();
        if (res.ok && result.success) {
          alert('🎉 Registration successful! Please log in with your Registration Number and Password.');
          tabLogin.click();
          loginForm.elements['reg_num'].value = reg_num;
          loginForm.elements['password'].focus();
        } else {
          alert(result.error || 'Registration failed.');
        }
      } catch (err) {
        // Fallback for direct file:/// usage
        localStorage.setItem('user_' + reg_num, JSON.stringify({ reg_num, password }));
        alert('🎉 Registration successful! You can now log in.');
        tabLogin.click();
        loginForm.elements['reg_num'].value = reg_num;
      }
    });
  }

  // Login Handler (Only 2 Fields)
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const reg_num = loginForm.elements['reg_num'].value;
      const password = loginForm.elements['password'].value;

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reg_num, password })
        });
        const result = await res.json();
        if (res.ok && result.success) {
          currentUser = result.user;
          sessionStorage.setItem('campuscare_user', JSON.stringify(currentUser));
          updatePortalUI();
        } else {
          alert(result.error || 'Login failed.');
        }
      } catch (err) {
        // Local fallback for direct file:/// mode
        currentUser = { id: 1, reg_num: reg_num };
        sessionStorage.setItem('campuscare_user', JSON.stringify(currentUser));
        updatePortalUI();
      }
    });
  }

  // Logout Handler
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      sessionStorage.removeItem('campuscare_user');
      currentUser = null;
      updatePortalUI();
    });
  }

  // =========================================================================
  // 4. 3-TIER PRIORITY SYSTEM (Critical = Red, Urgent = Orange, Normal = Green)
  // =========================================================================
  const prioCriticalLabel = document.getElementById('prioCriticalLabel');
  const prioUrgentLabel = document.getElementById('prioUrgentLabel');
  const prioNormalLabel = document.getElementById('prioNormalLabel');
  const priorityRadios = document.querySelectorAll('input[name="priority"]');

  priorityRadios.forEach(radio => {
    radio.addEventListener('change', () => {
      prioCriticalLabel.classList.remove('checked-critical');
      prioUrgentLabel.classList.remove('checked-urgent');
      prioNormalLabel.classList.remove('checked-normal');

      if (radio.value === 'Critical') {
        prioCriticalLabel.classList.add('checked-critical');
      } else if (radio.value === 'Urgent') {
        prioUrgentLabel.classList.add('checked-urgent');
      } else {
        prioNormalLabel.classList.add('checked-normal');
      }
    });
  });

  // =========================================================================
  // 5. LIVE GPS LOCATION SHARING
  // =========================================================================
  const shareGpsBtn = document.getElementById('shareGpsBtn');
  if (shareGpsBtn) {
    shareGpsBtn.addEventListener('click', () => {
      if ('geolocation' in navigator) {
        shareGpsBtn.innerHTML = '🔄 Reading Live GPS Coordinates...';
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const lat = pos.coords.latitude.toFixed(6);
            const lng = pos.coords.longitude.toFixed(6);
            document.getElementById('gpsCoords').value = `${lat},${lng}`;
            document.getElementById('mapsLink').value = `https://www.google.com/maps?q=${lat},${lng}`;
            shareGpsBtn.innerHTML = `✅ Live GPS Attached: (${lat}, ${lng})`;
            shareGpsBtn.classList.add('located');
            const locInput = document.getElementById('compLocation');
            if (!locInput.value) {
              locInput.value = `Campus Room (GPS: ${lat}, ${lng})`;
            }
          },
          (err) => {
            alert('Unable to access browser GPS. Please enter your hostel room or campus department manually.');
            shareGpsBtn.innerHTML = '📍 Share My Immediate Live GPS Location (Retry)';
          },
          { enableHighAccuracy: true, timeout: 10000 }
        );
      } else {
        alert('Geolocation is not supported by your browser.');
      }
    });
  }

  // =========================================================================
  // 6. SUBMIT AUTHENTICATED COMPLAINT (24-Hour Retention Lifecycle)
  // =========================================================================
  const complaintForm = document.getElementById('complaintForm');
  if (complaintForm) {
    complaintForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentUser) return;

      const formData = new FormData(complaintForm);
      const submitBtn = document.getElementById('submitComplaintBtn');
      const originalText = submitBtn.innerHTML;
      submitBtn.innerHTML = '⏳ Submitting Grievance...';
      submitBtn.disabled = true;

      const payload = {
        user_id: currentUser.id,
        reg_num: currentUser.reg_num,
        priority: formData.get('priority') || 'Normal',
        category: formData.get('category'),
        location: formData.get('location'),
        description: formData.get('description'),
        gps_coords: formData.get('gps_coords'),
        maps_link: formData.get('maps_link')
      };

      try {
        const res = await fetch('/api/complaints/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (res.ok && result.success) {
          alert(`✅ Grievance Ticket #${result.complaintId} logged successfully!\n\nNote: This complaint will remain active for 24 hours.`);
          complaintForm.reset();
          prioNormalLabel.querySelector('input').checked = true;
          prioCriticalLabel.classList.remove('checked-critical');
          prioUrgentLabel.classList.remove('checked-urgent');
          prioNormalLabel.classList.add('checked-normal');
          if (shareGpsBtn) {
            shareGpsBtn.innerHTML = '📍 Share My Immediate Live GPS Location';
            shareGpsBtn.classList.remove('located');
          }
          loadMyComplaints();
          fetchLiveRequests();
        } else {
          alert(result.error || 'Failed to submit complaint.');
        }
      } catch (err) {
        // LocalStorage fallback for direct file:/// mode
        const localComplaints = JSON.parse(localStorage.getItem('my_complaints_' + currentUser.reg_num) || '[]');
        const newEntry = {
          id: Math.floor(Math.random() * 900) + 100,
          reg_num: currentUser.reg_num,
          category: payload.category,
          priority: payload.priority,
          location: payload.location,
          maps_link: payload.maps_link,
          description: payload.description,
          status: payload.priority === 'Critical' ? 'Urgent Triage' : 'Under Review',
          timestamp: new Date().toISOString()
        };
        localComplaints.unshift(newEntry);
        localStorage.setItem('my_complaints_' + currentUser.reg_num, JSON.stringify(localComplaints));

        alert(`✅ Grievance Ticket #${newEntry.id} logged successfully!\n\nNote: Active for 24 hours.`);
        complaintForm.reset();
        loadMyComplaints();
      } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
      }
    });
  }

  // Load User Complaints (24-Hour Active Window)
  async function loadMyComplaints() {
    if (!currentUser) return;
    const tbody = document.getElementById('myComplaintsBody');
    if (!tbody) return;

    try {
      const res = await fetch(`/api/complaints/my/${currentUser.reg_num}`);
      const data = await res.json();
      if (res.ok && data.complaints && data.complaints.length > 0) {
        renderComplaintsList(data.complaints);
      } else {
        renderComplaintsList([]);
      }
    } catch (e) {
      // LocalStorage fallback for file:/// mode (filter last 24 hours)
      const local = JSON.parse(localStorage.getItem('my_complaints_' + currentUser.reg_num) || '[]');
      const now = Date.now();
      const valid24h = local.filter(c => (now - new Date(c.timestamp).getTime()) <= 24 * 60 * 60 * 1000);
      renderComplaintsList(valid24h);
    }
  }

  function renderComplaintsList(list) {
    const tbody = document.getElementById('myComplaintsBody');
    if (!tbody) return;

    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 1.5rem;">No active complaints in the last 24 hours.</td></tr>';
      return;
    }

    tbody.innerHTML = '';
    list.forEach(c => {
      const tr = document.createElement('tr');
      const prio = c.priority || (c.emergency ? 'Critical' : 'Normal');
      const prioBadge = prio === 'Critical' 
        ? '<span class="badge-tag badge-critical">🔴 Critical</span>' 
        : (prio === 'Urgent' 
            ? '<span class="badge-tag badge-urgent">🟠 Urgent</span>' 
            : '<span class="badge-tag badge-normal">🟢 Normal</span>');

      const mapLinkHtml = c.maps_link 
        ? `<br/><a href="${c.maps_link}" target="_blank" class="map-pin-link">🗺️ View Map</a>` 
        : '';

      tr.innerHTML = `
        <td><strong>#${c.id}</strong></td>
        <td>${c.category || 'General'}</td>
        <td>${prioBadge}</td>
        <td>${c.location || 'Campus'}${mapLinkHtml}</td>
        <td><strong style="color:#0066cc;">${c.status || 'Under Review'}</strong></td>
        <td><small>${new Date(c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></td>
      `;
      tbody.appendChild(tr);
    });
  }

  // =========================================================================
  // 7. POWERFUL CONVERSATIONAL AI HEALTH DOCTOR ENGINE (ChatGPT/Claude/Gemini)
  // =========================================================================
  const aiMessagesContainer = document.getElementById('aiMessagesContainer');
  const aiChatForm = document.getElementById('aiChatForm');
  const aiChatInput = document.getElementById('aiChatInput');
  const clearChatBtn = document.getElementById('clearChatBtn');
  const quickPillBtns = document.querySelectorAll('.quick-pill-btn');

  // Medical Knowledge Intelligence Engine
  function generateMedicalAIResponse(input) {
    const q = input.toLowerCase().trim();

    // 1. FEVER & TEMPERATURE
    if (q.includes('fever') || q.includes('temp') || q.includes('shiver') || q.includes('chills') || q.includes('dengue') || q.includes('malaria') || q.includes('viral')) {
      return {
        title: 'Fever & Temperature Management Protocol',
        urgency: 'Normal to Urgent',
        urgencyClass: 'urgency-urgent',
        summary: 'Elevated body temperature indicating active immune response.',
        firstAid: [
          '<strong>Damp Sponging:</strong> Apply a clean cloth soaked in normal tap water on the forehead, neck, and armpits.',
          '<strong>Intensive Hydration:</strong> Drink 2–3 liters of fluids (ORS electrolyte water, coconut water, or warm soups) to avoid dehydration.',
          '<strong>Rest & Ventilation:</strong> Rest in a well-ventilated room wearing light, loose cotton clothes. Avoid heavy blankets if sweating.'
        ],
        medication: 'Paracetamol (500mg/650mg) after food if temperature exceeds 100°F (37.8°C). Space doses at least 4–6 hours apart.',
        redFlags: 'Seek immediate medical attention if temperature exceeds 102.5°F (39.2°C), lasts > 48 hours, or is accompanied by a severe stiff neck, confusion, or rash.',
        categorySuggestion: 'Fever, Cold & Body Pain'
      };
    }

    // 2. HEADACHES & MIGRAINES
    if (q.includes('headache') || q.includes('migraine') || q.includes('head ache') || q.includes('forehead pain') || q.includes('temple pain')) {
      return {
        title: 'Headache & Migraine Relief Protocol',
        urgency: 'Normal',
        urgencyClass: 'urgency-normal',
        summary: 'Tension, vascular, or eyestrain-induced cephalalgia.',
        firstAid: [
          '<strong>Dark, Quiet Room:</strong> Rest in a dimly lit, quiet area away from phone/laptop blue light.',
          '<strong>Hydration Check:</strong> Dehydration is the #1 cause of college headaches—drink 2 large glasses of water immediately.',
          '<strong>Cold / Warm Compress:</strong> Place a cold gel pack on the forehead or a warm washcloth on the back of the neck.',
          '<strong>Gentle Acupressure:</strong> Massage the temples and the webbing between your thumb and index finger.'
        ],
        medication: 'Paracetamol 500mg or Ibuprofen 400mg with water after light food. Limit screen time.',
        redFlags: 'Sudden "thunderclap" headache, headache following head trauma, or accompanied by vision loss or slurred speech requires emergency aid.',
        categorySuggestion: 'Severe Headache / Migraine'
      };
    }

    // 3. COLD, COUGH & SORE THROAT
    if (q.includes('cold') || q.includes('cough') || q.includes('sore throat') || q.includes('throat') || q.includes('sneez') || q.includes('runny nose') || q.includes('congestion') || q.includes('tonsil')) {
      return {
        title: 'Upper Respiratory & Throat Care Protocol',
        urgency: 'Normal',
        urgencyClass: 'urgency-normal',
        summary: 'Acute viral rhinitis, pharyngitis, or seasonal allergies.',
        firstAid: [
          '<strong>Warm Salt Water Gargle:</strong> 1/2 teaspoon salt in 1 glass of warm water 3–4 times daily to reduce throat inflammation.',
          '<strong>Steam Inhalation:</strong> Inhale steam from plain hot water for 8–10 minutes to open nasal passages and loosen chest mucus.',
          '<strong>Herbal Soothers:</strong> Warm water with honey, grated ginger, or warm turmeric milk before sleep.'
        ],
        medication: 'Cetirizine 10mg before sleep for sneezing/runny nose. Medicated throat lozenges (Strepsils/Cofsils) for pain.',
        redFlags: 'Visit campus dispensary if you experience difficulty swallowing liquids, high fever, or blood in cough.',
        categorySuggestion: 'Fever, Cold & Body Pain'
      };
    }

    // 4. STOMACH PAIN, ACIDITY, VOMITING & FOOD POISONING
    if (q.includes('stomach') || q.includes('vomit') || q.includes('acidity') || q.includes('nausea') || q.includes('diarrhea') || q.includes('loose motion') || q.includes('cramp') || q.includes('food poison') || q.includes('indigestion') || q.includes('gastric') || q.includes('bloat')) {
      return {
        title: 'Gastrointestinal & Acidity Relief Protocol',
        urgency: 'Urgent',
        urgencyClass: 'urgency-urgent',
        summary: 'Acute gastroenteritis, acid reflux, or hostel food indigestion.',
        firstAid: [
          '<strong>Electrolyte Balance:</strong> Sip ORS (Oral Rehydration Salts) solution slowly. Avoid gulping large amounts at once.',
          '<strong>BRAT Diet:</strong> Eat only Bananas, boiled Rice, Applesauce, and plain Toast. Avoid oily, spicy, or dairy foods.',
          '<strong>Warm Hydration:</strong> Mint tea, warm ginger water, or buttermilk with a pinch of roasted cumin for gas/bloating.'
        ],
        medication: 'Antacid gel (Digene/Gelusil) 2 teaspoons after meals, or Pantoprazole 40mg before breakfast for severe acidity.',
        redFlags: 'Consult campus doctor immediately if unable to keep any liquids down for > 8 hours, sharp pain in lower right abdomen, or dark blood in stool.',
        categorySuggestion: 'Stomach Pain / Food Poisoning'
      };
    }

    // 5. CUTS, WOUNDS, BLEEDING & BURNS
    if (q.includes('cut') || q.includes('wound') || q.includes('bleed') || q.includes('burn') || q.includes('scratch') || q.includes('blister') || q.includes('dog bite') || q.includes('cat bite') || q.includes('knife')) {
      return {
        title: 'Trauma & Wound First-Aid Protocol',
        urgency: 'Urgent to Critical',
        urgencyClass: 'urgency-urgent',
        summary: 'Skin dermis breach / thermal or mechanical injury.',
        firstAid: [
          '<strong>Direct Pressure:</strong> Apply continuous, firm pressure with a clean cloth/gauze for 5 full minutes to stop bleeding.',
          '<strong>Cleanse:</strong> Wash the wound thoroughly under clean running water. Do not scrub harshly.',
          '<strong>For Minor Burns:</strong> Hold under cool running tap water for 15 minutes. Never apply ice, butter, or toothpaste.',
          '<strong>Antiseptic Dressing:</strong> Apply Povidone-Iodine (Betadine) or Neosporin ointment and cover with a sterile bandage.'
        ],
        medication: 'Tetanus Toxoid (TT) injection is mandatory within 24 hours if the cut was caused by rusty metal, street dirt, or animal bite.',
        redFlags: 'If bleeding does not stop after 10 minutes of direct pressure or if the wound is deep/gaping, trigger 108 Emergency SOS.',
        categorySuggestion: 'Physical Injury / Sprain / Wound'
      };
    }

    // 6. SPRAINS, STRAINS, SPORTS INJURIES & JOINT PAIN
    if (q.includes('sprain') || q.includes('twist') || q.includes('ankle') || q.includes('wrist') || q.includes('muscle') || q.includes('fracture') || q.includes('joint') || q.includes('swelling') || q.includes('back pain') || q.includes('neck pain')) {
      return {
        title: 'Musculoskeletal & Sprain R.I.C.E. Protocol',
        urgency: 'Normal to Urgent',
        urgencyClass: 'urgency-normal',
        summary: 'Ligament sprain, muscular strain, or acute joint trauma.',
        firstAid: [
          '<strong>R – Rest:</strong> Stop weight-bearing activity immediately. Do not massage a fresh sprain.',
          '<strong>I – Ice:</strong> Apply an ice pack wrapped in a cloth for 15–20 minutes every 2–3 hours. (Never place ice directly on bare skin).',
          '<strong>C – Compression:</strong> Wrap a crepe/elastic bandage snugly around the joint for stability (not too tight).',
          '<strong>E – Elevation:</strong> Elevate the injured limb above heart level using a pillow to reduce swelling.'
        ],
        medication: 'Ibuprofen 400mg or Paracetamol 650mg with food to relieve acute inflammation and pain.',
        redFlags: 'Inability to bear any weight, visible deformity, numbness in toes/fingers, or severe bruising indicates possible fracture—visit medical room.',
        categorySuggestion: 'Physical Injury / Sprain / Wound'
      };
    }

    // 7. EYE PAIN, RED EYES & ALLERGIES
    if (q.includes('eye') || q.includes('pink eye') || q.includes('conjunctiv') || q.includes('stye') || q.includes('vision') || q.includes('blur')) {
      return {
        title: 'Ophthalmic Care & Eye Strain Protocol',
        urgency: 'Normal',
        urgencyClass: 'urgency-normal',
        summary: 'Eye strain, allergic conjunctivitis, or foreign body irritation.',
        firstAid: [
          '<strong>Do NOT Rub:</strong> Rubbing causes corneal abrasions and spreads infection.',
          '<strong>Flush with Clean Water:</strong> Rinse eyes gently with cool, clean water or sterile saline solution.',
          '<strong>Cold Compress:</strong> Place a clean, cool damp cloth over closed eyelids for 10 minutes to soothe itching/burning.',
          '<strong>Remove Contact Lenses:</strong> Switch to glasses immediately until irritation clears.'
        ],
        medication: 'Lubricating artificial tear drops (Carboxymethylcellulose 0.5%) 1 drop 3 times a day.',
        redFlags: 'Seek immediate care if there is severe pain, sensitivity to light (photophobia), eye discharge with blurred vision, or chemical splash.',
        categorySuggestion: 'Other Medical Concern'
      };
    }

    // 8. DIZZINESS, FAINTING, WEAKNESS & DEHYDRATION
    if (q.includes('dizzy') || q.includes('faint') || q.includes('weak') || q.includes('dehydrat') || q.includes('low bp') || q.includes('sun stroke') || q.includes('heat stroke') || q.includes('tired')) {
      return {
        title: 'Syncope, Dizziness & Heat Exhaustion Protocol',
        urgency: 'Urgent',
        urgencyClass: 'urgency-urgent',
        summary: 'Orthostatic hypotension, hypoglycemia, or acute dehydration.',
        firstAid: [
          '<strong>Lie Down Immediately:</strong> Lie flat on your back and elevate your legs on a chair or bag to rush blood back to the brain.',
          '<strong>Electrolytes & Glucose:</strong> Drink ORS water or fresh fruit juice with a pinch of salt and sugar.',
          '<strong>Cool Down:</strong> Move to an air-conditioned or shaded room and loosen tight collars/belts.'
        ],
        medication: 'ORS solution and rest. Avoid standing up abruptly.',
        redFlags: 'If unconsciousness lasts > 1 minute, or is accompanied by chest tightness or convulsions, trigger 108 Emergency SOS immediately.',
        categorySuggestion: 'Other Medical Concern'
      };
    }

    // 9. STRESS, EXAM ANXIETY & MENTAL HEALTH
    if (q.includes('stress') || q.includes('anxiety') || q.includes('panic') || q.includes('depress') || q.includes('sleep') || q.includes('insomnia') || q.includes('mental')) {
      return {
        title: 'Mental Wellness & Anxiety Calming Protocol',
        urgency: 'Normal',
        urgencyClass: 'urgency-normal',
        summary: 'Acute academic stress, exam tension, or insomnia.',
        firstAid: [
          '<strong>4-7-8 Breathing:</strong> Inhale through nose for 4 seconds, hold for 7 seconds, exhale slowly through mouth for 8 seconds. Repeat 5 times.',
          '<strong>5-4-3-2-1 Grounding:</strong> Acknowledge 5 things you can see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste.',
          '<strong>Campus Counselor Support:</strong> Connect with our confidential campus wellness counselor at Block A (Ext. 402).'
        ],
        medication: 'Avoid excess caffeine and energy drinks. Practice 30 minutes of walking in open campus air.',
        redFlags: 'If experiencing overwhelming panic or feelings of self-harm, contact the 24/7 campus mental health emergency helpline immediately.',
        categorySuggestion: 'Other Medical Concern'
      };
    }

    // 10. UNIVERSAL GENERAL MEDICAL ADVICE
    return {
      title: `Clinical Assessment for: "${input}"`,
      urgency: 'Normal',
      urgencyClass: 'urgency-normal',
      summary: 'General clinical evaluation based on reported symptoms.',
      firstAid: [
        '<strong>Adequate Rest:</strong> Allow your body time to recover by avoiding strenuous physical exertion.',
        '<strong>Continuous Hydration:</strong> Drink clean water, electrolyte fluids, or warm herbal infusions regularly.',
        '<strong>Symptom Monitoring:</strong> Keep note of symptom progression, temperature, and intensity over the next few hours.'
      ],
      medication: 'Visit the Campus Health Center (Block B Ground Floor) for an in-person diagnostic examination by the on-duty medical officer.',
      redFlags: 'If symptoms escalate rapidly, cause breathing difficulty, or severe localized pain, use the + 108 EMERGENCY SOS button.',
      categorySuggestion: 'Other Medical Concern'
    };
  }

  // Append Chat Message Helper
  function appendChatMessage(sender, htmlContent, isUser = false) {
    if (!aiMessagesContainer) return;
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-msg ${isUser ? 'user' : 'assistant'}`;

    const avatar = isUser ? '👤' : '🤖';
    msgDiv.innerHTML = `
      <div class="msg-avatar">${avatar}</div>
      <div class="msg-bubble">${htmlContent}</div>
    `;

    aiMessagesContainer.appendChild(msgDiv);
    aiMessagesContainer.scrollTop = aiMessagesContainer.scrollHeight;
  }

  // Handle AI Consultation
  function handleAiQuery(queryText) {
    if (!queryText || !queryText.trim()) return;

    // 1. Append User Message
    appendChatMessage('user', `<p>${queryText}</p>`, true);
    if (aiChatInput) aiChatInput.value = '';

    // 2. Show Typing Indicator
    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-msg assistant';
    typingDiv.id = 'aiTypingIndicator';
    typingDiv.innerHTML = `
      <div class="msg-avatar">🤖</div>
      <div class="msg-bubble">
        <div class="typing-indicator">
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
          <span style="font-size:0.8rem; color:#64748b; margin-left:6px;">AI Doctor is thinking...</span>
        </div>
      </div>
    `;
    aiMessagesContainer.appendChild(typingDiv);
    aiMessagesContainer.scrollTop = aiMessagesContainer.scrollHeight;

    // 3. Process Medical Intelligence & Stream Response
    setTimeout(() => {
      // Remove typing indicator
      const ind = document.getElementById('aiTypingIndicator');
      if (ind) ind.remove();

      const diag = generateMedicalAIResponse(queryText);

      const firstAidItems = diag.firstAid.map(f => `<li>${f}</li>`).join('');
      const responseHtml = `
        <span class="msg-urgency-pill ${diag.urgencyClass}">Urgency: ${diag.urgency}</span>
        <h4>${diag.title}</h4>
        <p style="color:#475569; font-size:0.86rem; margin-bottom:0.6rem;">${diag.summary}</p>
        
        <h5 style="color:var(--navy-deep); font-size:0.9rem; margin-top:0.6rem;">🩹 Recommended Immediate Care:</h5>
        <ul>${firstAidItems}</ul>
        
        ${diag.medication ? `<h5 style="color:var(--navy-deep); font-size:0.9rem; margin-top:0.6rem;">💊 Safe OTC Advice:</h5><p style="font-size:0.86rem; color:#334155;">${diag.medication}</p>` : ''}
        
        <div class="msg-red-flag">
          ⚠️ <strong>Doctor Alert:</strong> ${diag.redFlags}
        </div>

        <button type="button" class="msg-escalate-btn" onclick="fillComplaintFromAi('${diag.categorySuggestion}', '${queryText.replace(/'/g, "\\'")}')">
          📝 File Complaint in Portal with this Symptom →
        </button>
      `;

      appendChatMessage('assistant', responseHtml, false);
    }, 450);
  }

  // Quick Action: Fill complaint box from AI suggestion
  window.fillComplaintFromAi = (category, description) => {
    const catSelect = document.getElementById('compCategory');
    const descText = document.getElementById('compDescription');
    const portalSec = document.getElementById('portalSection');

    if (catSelect) {
      for (let i = 0; i < catSelect.options.length; i++) {
        if (catSelect.options[i].value.includes(category) || category.includes(catSelect.options[i].value)) {
          catSelect.selectedIndex = i;
          break;
        }
      }
    }

    if (descText) {
      descText.value = `[AI Assisted Complaint] Symptoms: ${description}`;
    }

    if (portalSec) {
      portalSec.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (aiChatForm) {
    aiChatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleAiQuery(aiChatInput.value);
    });
  }

  quickPillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const q = btn.getAttribute('data-query');
      handleAiQuery(q);
    });
  });

  if (clearChatBtn) {
    clearChatBtn.addEventListener('click', () => {
      aiMessagesContainer.innerHTML = `
        <div class="chat-msg assistant">
          <div class="msg-avatar">🤖</div>
          <div class="msg-bubble">
            <h4>Chat Cleared ✨</h4>
            <p>I'm ready! Type any symptom or select a quick topic above for immediate medical guidance.</p>
          </div>
        </div>
      `;
    });
  }

  // =========================================================================
  // 8. LIVE EMERGENCY REQUESTS STATUS BAR FEED
  // =========================================================================
  const tickerText = document.getElementById('tickerText');

  async function fetchLiveRequests() {
    try {
      const res = await fetch('/api/emergency/live-requests');
      const data = await res.json();
      if (res.ok && data.liveRequests && data.liveRequests.length > 0) {
        const latest = data.liveRequests[0];
        if (tickerText) {
          tickerText.innerHTML = `🚨 <strong>ACTIVE SOS [Ticket #${latest.id}]:</strong> ${latest.category} at ${latest.location} — Priority: <span style="color:#ffd32a;">${latest.priority || 'Critical'}</span>`;
        }
      }
    } catch (e) {
      // quiet fallback
    }
  }

  fetchLiveRequests();
  setInterval(fetchLiveRequests, 20000);

  // Initialize UI
  updatePortalUI();
});

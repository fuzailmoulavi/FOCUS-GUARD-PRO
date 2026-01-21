// --- GLOBAL STATE ---
window.assignments = JSON.parse(localStorage.getItem('focusAssignmentsV3')) || [];
window.isFocusMode = false;

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    console.log("FocusGuard Pro Initialized");
    renderAssignments();
});

// --- CORE CALCULATIONS ---
function calculateLogic(task) {
    try {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        
        if (!task.deadline) return { text: "No Date Set", isUrgent: false, daysLeft: 0 };

        const deadline = new Date(task.deadline + 'T00:00:00'); 
        const diffTime = deadline - today;
        const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 

        let planText = "";
        let isUrgent = false;

        if (daysLeft < 0) return { text: "OVERDUE! Submit immediately.", isUrgent: true, daysLeft };
        if (daysLeft === 0) return { text: `Due TODAY! Complete all ${task.pages} pages.`, isUrgent: true, daysLeft };

        if (task.mode === 'consistent') {
            const pagesPerDay = Math.ceil(task.pages / daysLeft);
            planText = `Do ${pagesPerDay} pages today.`;
            isUrgent = true; 
        } 
        else if (task.mode === 'last_minute') {
            const maxCapacity = 10;
            const daysNeeded = Math.ceil(task.pages / maxCapacity);

            if (daysLeft > daysNeeded) {
                const buffer = daysLeft - daysNeeded;
                planText = `Chill. Start in ${buffer} days.`;
                isUrgent = false;
            } else {
                planText = `CRUNCH TIME! Do ${maxCapacity} pages today.`;
                isUrgent = true;
            }
        }
        return { text: planText, isUrgent, daysLeft };
    } catch (e) {
        console.error("Calc Error:", e);
        return { text: "Error calculating plan", isUrgent: true, daysLeft: 0 };
    }
}

// --- APP ACTIONS ---
window.addAssignment = function() {
    const nameInput = document.getElementById('taskName');
    const dateInput = document.getElementById('taskDate');
    const pagesInput = document.getElementById('taskPages');
    const modeInput = document.querySelector('input[name="taskMode"]:checked');

    if (!nameInput.value || !dateInput.value || isNaN(parseInt(pagesInput.value))) {
        alert("Please fill in all fields correctly.");
        return;
    }

    const newAssignment = {
        id: Date.now(),
        name: nameInput.value.trim(),
        deadline: dateInput.value,
        pages: parseInt(pagesInput.value),
        mode: modeInput.value, 
        status: 'not-started'
    };

    window.assignments.push(newAssignment);
    saveData();
    
    // Reset Form
    nameInput.value = '';
    dateInput.value = '';
    pagesInput.value = '';
};

window.toggleFocusMode = function() {
    window.isFocusMode = !window.isFocusMode;
    const btn = document.getElementById('focusBtn');
    const circle = document.getElementById('focusToggleCircle');
    const label = document.getElementById('focusLabel');
    
    btn.classList.toggle('bg-indigo-600', window.isFocusMode);
    btn.classList.toggle('bg-gray-200', !window.isFocusMode);
    circle.classList.toggle('translate-x-5', window.isFocusMode);
    circle.classList.toggle('translate-x-0', !window.isFocusMode);
    label.classList.toggle('text-indigo-600', window.isFocusMode);
    
    updateSystemStatus();
};

window.updateStatus = function(id, newStatus) {
    const task = window.assignments.find(t => t.id === id);
    if (task) {
        task.status = newStatus;
        saveData();
    }
};

window.deleteAssignment = function(id) {
    if(confirm("Delete this assignment?")) {
        window.assignments = window.assignments.filter(t => t.id !== id);
        saveData();
    }
};

function saveData() {
    localStorage.setItem('focusAssignmentsV3', JSON.stringify(window.assignments));
    renderAssignments();
}

// --- UI RENDERING ---
function renderAssignments() {
    const list = document.getElementById('taskList');
    list.innerHTML = '';
    window.assignments.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

    let globalUrgency = false;

    if (window.assignments.length === 0) {
        list.innerHTML = `<div class="text-center py-10 text-gray-400 bg-gray-50 rounded-lg border border-dashed border-gray-300">No active assignments.</div>`;
    }

    window.assignments.forEach(task => {
        const logic = calculateLogic(task);
        if (task.status === 'completed') logic.isUrgent = false;
        if (logic.isUrgent) globalUrgency = true;

        let borderColor = 'border-l-4 border-blue-400';
        if (task.status === 'completed') borderColor = 'border-l-4 border-green-400 opacity-60';
        else if (logic.isUrgent) borderColor = task.mode === 'last_minute' ? 'border-l-4 border-red-600 pulse-red' : 'border-l-4 border-red-500';

        const card = document.createElement('div');
        card.className = `bg-white border border-gray-200 p-4 rounded-lg shadow-sm ${borderColor} fade-in mb-3`;
        card.innerHTML = `
            <div class="flex justify-between items-center mb-1">
                <h3 class="font-bold text-gray-800 text-lg">${task.name}</h3>
                ${task.status === 'completed' ? '<span class="bg-green-100 text-green-600 text-xs px-2 py-1 rounded font-bold">Done</span>' : ''}
            </div>
            <div class="flex justify-between text-xs text-gray-500 mb-2">
                <span>${task.pages} pgs</span>
                <span>${logic.daysLeft} days left</span>
                <span class="uppercase font-bold">${task.mode.replace('_', ' ')}</span>
            </div>
            <div class="bg-slate-50 p-2 rounded border text-sm font-medium">
                Plan: <span class="${logic.isUrgent && task.status !== 'completed' ? 'text-red-600 font-bold' : 'text-gray-600'}">${logic.text}</span>
            </div>
            <div class="mt-3 pt-3 border-t flex gap-2">
                <button onclick="updateStatus(${task.id}, 'not-started')" class="flex-1 py-1 text-xs rounded border ${task.status === 'not-started' ? 'bg-gray-100 font-bold' : ''}">To Do</button>
                <button onclick="updateStatus(${task.id}, 'in-progress')" class="flex-1 py-1 text-xs rounded border ${task.status === 'in-progress' ? 'bg-yellow-50 font-bold text-yellow-700' : ''}">Doing</button>
                <button onclick="updateStatus(${task.id}, 'completed')" class="flex-1 py-1 text-xs rounded border ${task.status === 'completed' ? 'bg-green-50 font-bold text-green-700' : ''}">Done</button>
                <button onclick="deleteAssignment(${task.id})" class="text-gray-300 hover:text-red-500 px-2"><i class="fas fa-trash"></i></button>
            </div>`;
        list.appendChild(card);
    });
    updateSystemStatus(globalUrgency);
}

function updateSystemStatus(isUrgent) {
    const card = document.getElementById('statusCard');
    const icon = document.getElementById('statusIcon');
    const text = document.getElementById('statusText');
    const title = card.querySelector('p.font-bold');
    
    if (window.isFocusMode) {
         card.className = "bg-red-900 text-white p-5 rounded shadow-lg border-l-4 border-red-500";
         icon.className = "fas fa-ban text-2xl mr-3 mt-1";
         title.innerText = "FOCUS MODE ACTIVE";
         text.innerText = "All social apps are hard-locked.";
    } else if (isUrgent) {
        card.className = "bg-orange-100 border-l-4 border-orange-500 text-orange-800 p-5 rounded shadow-sm";
        icon.className = "fas fa-exclamation-triangle text-2xl mr-3 mt-1";
        title.innerText = "Work Required";
        text.innerText = "Tasks pending. Apps restricted.";
    } else {
        card.className = "bg-green-100 border-l-4 border-green-500 text-green-800 p-5 rounded shadow-sm";
        icon.className = "fas fa-check-circle text-2xl mr-3 mt-1";
        title.innerText = "System Clear";
        text.innerText = "You are ahead of schedule!";
    }
}

window.tryLaunchApp = function(appName) {
    if (window.isFocusMode) { alert("FOCUS MODE IS ON. App is locked."); return; }

    let blocker = null;
    for (let task of window.assignments) {
        if (task.status === 'completed') continue;
        const logic = calculateLogic(task);
        if (logic.isUrgent) { blocker = {task, logic}; break; }
    }

    if (blocker) {
        document.getElementById('blockerTaskName').innerText = blocker.task.name;
        document.getElementById('blockerPlan').innerText = blocker.logic.text;
        document.getElementById('warningModal').classList.remove('hidden');
    } else {
        alert(`Opening ${appName}... Enjoy!`);
    }
};

window.closeModal = () => document.getElementById('warningModal').classList.add('hidden');
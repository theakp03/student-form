const API_BASE_URL = 'http://localhost:3000/api';

// DOM Elements
const studentForm = document.getElementById('studentForm');
const studentsContainer = document.getElementById('studentsContainer');
const refreshBtn = document.getElementById('refreshBtn');

// Event Listeners
studentForm.addEventListener('submit', handleFormSubmit);
refreshBtn.addEventListener('click', loadStudents);

// Load students when page loads
document.addEventListener('DOMContentLoaded', loadStudents);

async function handleFormSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(studentForm);
    const studentData = {
        name: formData.get('name'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        course: formData.get('course'),
        year: formData.get('year'),
        address: formData.get('address')
    };

    try {
        const response = await fetch(`${API_BASE_URL}/students`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(studentData)
        });

        if (response.ok) {
            showMessage('Student registered successfully!', 'success');
            studentForm.reset();
            loadStudents();
        } else {
            const error = await response.json();
            showMessage(error.message || 'Error registering student', 'error');
        }
    } catch (error) {
        showMessage('Network error. Please try again.', 'error');
        console.error('Error:', error);
    }
}

async function loadStudents() {
    studentsContainer.innerHTML = '<div class="loading">Loading students...</div>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/students`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch students');
        }
        
        const students = await response.json();
        displayStudents(students);
    } catch (error) {
        studentsContainer.innerHTML = `<div class="error">Error loading students: ${error.message}</div>`;
        console.error('Error:', error);
    }
}

function displayStudents(students) {
    if (students.length === 0) {
        studentsContainer.innerHTML = '<div class="loading">No students registered yet.</div>';
        return;
    }

    const studentsHTML = students.map(student => `
        <div class="student-card">
            <h3>${student.name}</h3>
            <p><strong>Email:</strong> ${student.email}</p>
            <p><strong>Phone:</strong> ${student.phone}</p>
            <p><strong>Course:</strong> ${student.course}</p>
            <p><strong>Year:</strong> ${student.year}</p>
            <p><strong>Address:</strong> ${student.address}</p>
            <p><strong>Registered:</strong> ${new Date(student.created_at).toLocaleDateString()}</p>
        </div>
    `).join('');

    studentsContainer.innerHTML = studentsHTML;
}

function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = type;
    messageDiv.textContent = message;
    
    const container = document.querySelector('.container');
    container.insertBefore(messageDiv, container.firstChild);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}
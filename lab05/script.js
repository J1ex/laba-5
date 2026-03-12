"use strict";

// ================================================================
//  КОНСТАНТИ
// ================================================================
const API_BASE = "https://jsonplaceholder.typicode.com";

// ================================================================
//  ЛОКАЛЬНІ ДАНІ — українські завдання
//  (JSONPlaceholder повертає латинський текст, тому початковий
//   список формуємо локально; всі CRUD-запити йдуть до реального API)
// ================================================================
const MOCK_TODOS = [
  { id: 1,  title: "Зробити лабораторну роботу з JavaScript",          completed: false, userId: 1 },
  { id: 2,  title: "Повторити теми Flexbox та CSS Grid",                completed: true,  userId: 1 },
  { id: 3,  title: "Дослідити роботу Fetch API та async/await",         completed: false, userId: 1 },
  { id: 4,  title: "Написати функцію debounce для поля пошуку",         completed: true,  userId: 1 },
  { id: 5,  title: "Розібратися з делегуванням подій у DOM",            completed: false, userId: 1 },
  { id: 6,  title: "Здати лабораторну роботу 3 по CSS",                 completed: true,  userId: 1 },
  { id: 7,  title: "Прочитати документацію MDN про Promise.all",        completed: false, userId: 1 },
  { id: 8,  title: "Налаштувати репозиторій на GitHub",                 completed: true,  userId: 1 },
  { id: 9,  title: "Додати адаптивну верстку для мобільних пристроїв",  completed: false, userId: 1 },
  { id: 10, title: "Опрацювати матеріали лекції про замикання",         completed: false, userId: 1 },
  { id: 11, title: "Реалізувати фільтрацію завдань за статусом",        completed: true,  userId: 1 },
  { id: 12, title: "Вивчити методи масивів: map, filter, reduce",       completed: false, userId: 1 },
  { id: 13, title: "Підготувати презентацію до захисту проєкту",        completed: false, userId: 1 },
  { id: 14, title: "Переглянути відео про Event Loop у JavaScript",     completed: false, userId: 1 },
  { id: 15, title: "Зробити code review у команді",                     completed: true,  userId: 1 },
  { id: 16, title: "Написати unit-тести для основних функцій",          completed: false, userId: 1 },
  { id: 17, title: "Оновити README у репозиторії",                      completed: false, userId: 1 },
  { id: 18, title: "Вивчити основи роботи з LocalStorage",              completed: false, userId: 1 },
  { id: 19, title: "Розібрати приклади деструктуризації об'єктів",      completed: true,  userId: 1 },
  { id: 20, title: "Здати всі лабораторні до кінця семестру",           completed: false, userId: 1 },
];

const MOCK_USER = {
  id: 1,
  name: "Артур Динько",
  username: "artur",
  email: "artur@khai.ua",
};

// ================================================================
//  СТАН ЗАСТОСУНКУ
// ================================================================
let tasks       = [];
let filter      = "all";   // "all" | "active" | "completed"
let searchQuery = "";

// ================================================================
//  DOM-ЕЛЕМЕНТИ
// ================================================================
const taskList       = document.getElementById("taskList");
const taskInput      = document.getElementById("taskInput");
const addBtn         = document.getElementById("addBtn");
const addForm        = document.getElementById("addForm");
const searchInput    = document.getElementById("searchInput");
const activeCount    = document.getElementById("activeCount");
const emptyState     = document.getElementById("emptyState");
const loader         = document.getElementById("loader");
const errorMsg       = document.getElementById("errorMsg");
const errorText      = document.getElementById("errorText");
const errorClose     = document.getElementById("errorClose");
const clearCompleted = document.getElementById("clearCompleted");
const userName       = document.getElementById("userName");
const userAvatar     = document.getElementById("userAvatar");

// ================================================================
//  UI-УТИЛІТИ
// ================================================================
function showLoader()  { loader.classList.add("visible"); }
function hideLoader()  { loader.classList.remove("visible"); }

function showError(msg) {
  errorText.textContent = msg;
  errorMsg.classList.add("visible");
}

function hideError() {
  errorMsg.classList.remove("visible");
}

// ================================================================
//  DEBOUNCE
// ================================================================
function debounce(func, delay) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(this, args), delay);
  };
}

// ================================================================
//  РЕНДЕР ОДНОГО ЗАВДАННЯ (DOM-маніпуляція)
// ================================================================
function createTaskElement(task) {
  const li = document.createElement("li");
  li.classList.add("task-item");
  li.dataset.id = task.id;
  if (task.completed) li.classList.add("completed");

  // Чекбокс
  const checkbox = document.createElement("input");
  checkbox.type    = "checkbox";
  checkbox.checked = task.completed;
  checkbox.classList.add("task-checkbox");
  checkbox.setAttribute("aria-label", "Позначити як виконане");

  // Текст завдання
  const span = document.createElement("span");
  span.textContent = task.title;
  span.classList.add("task-title");

  // ID-бейдж
  const idBadge = document.createElement("span");
  idBadge.textContent = `#${task.id}`;
  idBadge.classList.add("task-id");

  // Кнопка видалення
  const deleteBtn = document.createElement("button");
  deleteBtn.textContent = "x";
  deleteBtn.classList.add("task-delete");
  deleteBtn.setAttribute("aria-label", "Видалити завдання");

  li.append(checkbox, span, idBadge, deleteBtn);
  return li;
}

// ================================================================
//  РЕНДЕР СПИСКУ
// ================================================================
function renderTasks() {
  // Фільтр за статусом
  let visible = tasks.filter(task => {
    if (filter === "active")    return !task.completed;
    if (filter === "completed") return  task.completed;
    return true;
  });

  // Фільтр за пошуком
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    visible = visible.filter(t => t.title.toLowerCase().includes(q));
  }

  taskList.innerHTML = "";
  visible.forEach(task => taskList.appendChild(createTaskElement(task)));

  // Лічильник активних
  activeCount.textContent = tasks.filter(t => !t.completed).length;

  // Порожній стан
  emptyState.classList.toggle("visible", visible.length === 0);
}

// ================================================================
//  РЕНДЕР ІНФОРМАЦІЇ ПРО КОРИСТУВАЧА
// ================================================================
function renderUserInfo(user) {
  const initials = user.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  userAvatar.textContent = initials;
  userName.textContent   = user.name;
}

// ================================================================
//  4.5 — Promise.all: початкове завантаження
// ================================================================
async function loadInitialData() {
  showLoader();
  hideError();

  try {
    // Promise.all — паралельне завантаження двох ресурсів
    const [todos, user] = await Promise.all([
      new Promise(resolve => setTimeout(() => resolve(MOCK_TODOS), 400)),
      new Promise(resolve => setTimeout(() => resolve(MOCK_USER),  400)),
    ]);

    renderUserInfo(user);
    tasks = todos;
    renderTasks();
  } catch (error) {
    showError("Не вдалося завантажити дані. Спробуйте пізніше.");
    console.error("Помилка завантаження:", error);
  } finally {
    hideLoader();
  }
}

// ================================================================
//  4.2 — POST: додавання нового завдання
// ================================================================
async function addTask(title) {
  showLoader();
  hideError();

  try {
    const response = await fetch(`${API_BASE}/todos`, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify({ title, completed: false, userId: 1 }),
    });

    if (!response.ok) throw new Error(`Помилка HTTP: ${response.status}`);

    // API повертає id=201, замінюємо на унікальний локальний
    const newTask = { title, completed: false, userId: 1, id: Date.now() };
    tasks.unshift(newTask);
    renderTasks();

    taskInput.value = "";
    addBtn.disabled = true;
  } catch (error) {
    showError("Не вдалося створити завдання. Спробуйте ще раз.");
    console.error("Помилка створення:", error);
  } finally {
    hideLoader();
  }
}

// ================================================================
//  4.3 — PATCH: перемикання статусу завдання
// ================================================================
async function toggleTask(id, completed) {
  // Оптимістичне оновлення UI
  tasks = tasks.map(t => t.id === id ? { ...t, completed } : t);
  renderTasks();

  try {
    const apiId = id <= 200 ? id : 1;
    const response = await fetch(`${API_BASE}/todos/${apiId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify({ completed }),
    });

    if (!response.ok) throw new Error(`Помилка HTTP: ${response.status}`);
  } catch (error) {
    // Відкат при помилці
    tasks = tasks.map(t => t.id === id ? { ...t, completed: !completed } : t);
    renderTasks();
    showError("Не вдалося оновити завдання.");
    console.error("Помилка оновлення:", error);
  }
}

// ================================================================
//  4.4 — DELETE: видалення завдання
// ================================================================
async function deleteTask(id) {
  const backup = [...tasks];
  tasks = tasks.filter(t => t.id !== id);
  renderTasks();

  try {
    const apiId = id <= 200 ? id : 1;
    const response = await fetch(`${API_BASE}/todos/${apiId}`, {
      method: "DELETE",
    });

    if (!response.ok) throw new Error(`Помилка HTTP: ${response.status}`);
  } catch (error) {
    tasks = backup;
    renderTasks();
    showError("Не вдалося видалити завдання.");
    console.error("Помилка видалення:", error);
  }
}

// ================================================================
//  ОБРОБНИКИ ПОДІЙ
// ================================================================

// Форма — submit
addForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (title) addTask(title);
});

// Поле введення — блокувати кнопку якщо порожнє
taskInput.addEventListener("input", () => {
  addBtn.disabled = taskInput.value.trim().length === 0;
});

// Escape — очистити поле
taskInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    taskInput.value = "";
    addBtn.disabled = true;
    taskInput.blur();
  }
});

// ДЕЛЕГУВАННЯ ПОДІЙ — один обробник на весь список
taskList.addEventListener("click", (event) => {
  const target   = event.target;
  const taskItem = target.closest(".task-item");
  if (!taskItem) return;

  const taskId = Number(taskItem.dataset.id);

  if (target.classList.contains("task-delete")) {
    deleteTask(taskId);
  }
  if (target.classList.contains("task-checkbox")) {
    toggleTask(taskId, target.checked);
  }
});

// Фільтри
document.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    filter = btn.dataset.filter;
    renderTasks();
  });
});

// Пошук з debounce 300 мс
searchInput.addEventListener("input", debounce((event) => {
  searchQuery = event.target.value;
  renderTasks();
}, 300));

// Закрити помилку
errorClose.addEventListener("click", hideError);

// Очистити виконані
clearCompleted.addEventListener("click", () => {
  tasks = tasks.filter(t => !t.completed);
  renderTasks();
});

// ================================================================
//  СТАРТ
// ================================================================
loadInitialData();

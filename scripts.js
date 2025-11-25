// ==========================================================
// 1. CONSTANTES GLOBAIS E ÍCONES
// ==========================================================

const TEMPO_FOCO = 25 * 60; 
const TEMPO_PAUSA_CURTA = 5 * 60; 
const TEMPO_PAUSA_LONGA = 15 * 60; 
const CICLO_POMODORO = 4;

const TRASH_ICON_SVG = `
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"
        viewBox="0 0 24 24" fill="none" 
        stroke="currentColor" stroke-width="2" stroke-linecap="round"
        stroke-linejoin="round" class="lucide lucide-trash-2">
        <path d="M3 6h18"/>
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
        <line x1="10" x2="10" y1="11" y2="17"/>
        <line x1="14" x2="14" y1="11" y2="17"/>
    </svg>
`;

// ==========================================================
// 2. FUNÇÕES AUXILIARES
// ==========================================================

function getCurrentTime(){
    const data = new Date();
    const horas = String(data.getHours()).padStart(2, '0');
    const minutos = String(data.getMinutes()).padStart(2, '0');
    return `${horas}:${minutos}`;
}


function formatarTempo(segundos) {
    const minutos = Math.floor(segundos / 60);
    const seg = segundos % 60;
    
    const mm = String(minutos).padStart(2, '0');
    const ss = String(seg).padStart(2, '0');

    return `${mm}:${ss}`;
}

// ==========================================================
// 3. CLASSE: PomodoroTimer
// ==========================================================

class PomodoroTimer {
    constructor(displayTempo, botoesModo, btnStart, btnPause) {
        this.displayTempo = displayTempo;
        this.botoesModo = botoesModo;
        this.btnStart = btnStart;
        this.btnPause = btnPause;

        this.modoAtual = "ongoing"; 
        this.tempoRestante = TEMPO_FOCO;
        this.pomodorosCompletos = 0;
        this.timerInterval = null;
        this.isRodando = false;

        this.botoesModo.forEach(btn => btn.addEventListener('click', () => this.handleModeChange(btn.getAttribute("data-mode"))));
        this.btnStart.addEventListener('click', () => this.iniciarContagem());
        this.btnPause.addEventListener('click', () => this.pausarContagem());

        this.displayTempo.textContent = formatarTempo(this.tempoRestante);
    }

    mudarModo(novoModo) {
        this.modoAtual = novoModo;

        if (novoModo === "ongoing") {
            this.tempoRestante = TEMPO_FOCO;
        } else { 
            if (this.pomodorosCompletos === CICLO_POMODORO) {
                this.tempoRestante = TEMPO_PAUSA_LONGA;
            } else {
                this.tempoRestante = TEMPO_PAUSA_CURTA;
            }
        }

        
        this.botoesModo.forEach(btn => {
            btn.classList.remove("active");
            if (btn.getAttribute("data-mode") === novoModo) {
                btn.classList.add("active");
            }
        });

        
        this.displayTempo.textContent = formatarTempo(this.tempoRestante);
    }

    iniciarContagem() {
        if (this.isRodando) return;

        this.isRodando = true;
        
       
        this.btnStart.style.display = 'none';
        this.btnPause.style.display = 'block';

        this.timerInterval = setInterval(() => {
            this.tempoRestante--;
            this.displayTempo.textContent = formatarTempo(this.tempoRestante);

            if (this.tempoRestante <= 0) {
                this.manipularTransicao(); 
            }
        }, 1000);
    }
    
    pausarContagem() {
        clearInterval(this.timerInterval);
        this.isRodando = false;
        this.btnStart.style.display = 'block';
        this.btnPause.style.display = 'none';
    }

    manipularTransicao() {
        
        this.pausarContagem();
        
        
        this.displayTempo.classList.add('blink'); 
        setTimeout(() => {
            this.displayTempo.classList.remove('blink');
        }, 1800); 

        
        if (this.modoAtual === "ongoing") {
            this.pomodorosCompletos++;
            
            
            if (this.pomodorosCompletos > CICLO_POMODORO) { 
                this.pomodorosCompletos = 1; 
            }

            this.mudarModo("break"); 
            
        } else { 
            this.mudarModo("ongoing"); 
        }
    }
    
    handleModeChange(novoModo) {
        
        if (this.isRodando) {
            this.pausarContagem();
        }
        this.mudarModo(novoModo);
    }
}


// ==========================================================
// 4. CLASSE: TaskManager
// ==========================================================

class TaskManager {
    constructor(selectors) {
        this.tasks = this._loadTasks();
        this.selectors = selectors;
        this.selectedCategory = { name: null, svg: null };

        this._setupEventListeners();
        this.renderTasks();
    }
    
   
    _saveTasks() {
        localStorage.setItem('pomodoroTasks', JSON.stringify(this.tasks));
    }

    _loadTasks() {
        const storedTasks = localStorage.getItem('pomodoroTasks');
        return storedTasks ? JSON.parse(storedTasks) : [];
    }
    
    
    _updateTaskListDisplay() {
        if (this.tasks.length === 0) {
            this.selectors.emptyState.style.display = 'flex';
            this.selectors.taskListElements.style.display = 'none';
        } else {
            this.selectors.emptyState.style.display = 'none';
            this.selectors.taskListElements.style.display = 'block';
        }
    }

    _updateTaskCounter() {
        this.selectors.tasksCounter.textContent = `Tasks List (${this.tasks.length} Tasks)`;
    }

    _renderTaskItem(task) {
        const statusText = task.done ? 'Done' : 'Pending';
        
        const taskHtmlString = `
            <div class="task-item ${task.done ? 'task-done' : ''}" 
                data-id="${task.id}" data-category="${task.category.name}">
                    
                <div class="task-leading-group">
                    <input type="checkbox" class="task-checkbox"
                        id="task-${task.id}" ${task.done ? 'checked' : ''}>
                    
                    <div class="category-icon-container">
                        ${task.category.svg}
                    </div>
                </div>

                <div class="task-content-group">
                    <label for="task-${task.id}" class="task-title">
                        ${task.description}
                    </label>
                    <span class="task-status">${statusText}</span>
                </div>
                
                <div class="task-trailing-group">
                    <span class="task-time">${task.time}</span>
                    
                    <button class="delete-task-btn" aria-label="Excluir tarefa">
                        ${TRASH_ICON_SVG}
                    </button>
                </div>
            </div>
        `;

        const wrapper = document.createElement('div');
        wrapper.innerHTML = taskHtmlString;
        return wrapper.firstElementChild;
    }

    renderTasks() {
        const header = this.selectors.taskListElements.querySelector('.card-header');

       
        while (
            this.selectors.taskListElements.lastElementChild &&
            this.selectors.taskListElements.lastElementChild !== header
        ) {
            this.selectors.taskListElements.removeChild(this.selectors.taskListElements.lastElementChild);
        }

        this.tasks.forEach(task => {
            const element = this._renderTaskItem(task);
            header.after(element);
        });

        this._updateTaskCounter();
        this._updateTaskListDisplay();
        this.updateDailyProgress();
        this._saveTasks(); 
    }
    
    // --- MODAL & NOVA TAREFA ---
    _openModal() {
        this.selectors.exibirModal.style.display = 'flex';
    }

    _closeModal() {
        this.selectors.exibirModal.style.display = 'none';

        this.selectors.novaTarefaInput.value = '';
        this.selectors.iconesTarefas.forEach(btn => btn.classList.remove('selected-category'));

        this.selectedCategory = { name: null, svg: null };

        this.selectors.novaTarefaInput.classList.remove('input-error'); 
        this.selectors.iconesTarefasFieldset.classList.remove('input-error'); 
        this.selectors.novaTarefaInput.placeholder = 'Digite o título da tarefa.';
    }

    _handleCategorySelect(button) {
        const isCurrentlySelected = button.classList.contains('selected-category');
        
        this.selectors.iconesTarefas.forEach(btn => btn.classList.remove('selected-category'));
        this.selectors.iconesTarefasFieldset.classList.remove('input-error'); 

        if (!isCurrentlySelected) {
            button.classList.add('selected-category');
            
            this.selectedCategory = {
                name: button.querySelector('p').textContent,
                svg: button.querySelector('svg').outerHTML
            };
        } else {
            this.selectedCategory = { name: null, svg: null };
        }
    }

    _addNewTask() {
        const description = this.selectors.novaTarefaInput.value.trim();
        let isValid = true;

        
        this.selectors.novaTarefaInput.classList.remove('input-error');
        this.selectors.iconesTarefasFieldset.classList.remove('input-error');
        this.selectors.novaTarefaInput.placeholder = 'Digite o título da tarefa.';


        if (description === '') {
            this.selectors.novaTarefaInput.classList.add('input-error');
            this.selectors.novaTarefaInput.placeholder = 'Título Obrigatório!';
            isValid = false;
        }

        if (!this.selectedCategory.name) {
            this.selectors.iconesTarefasFieldset.classList.add('input-error');
            isValid = false;
        }

        if (!isValid) return;

        const newTask = {
            id: Date.now(),
            description,
            category: this.selectedCategory,
            time: getCurrentTime(),
            done: false
        };

        this.tasks.unshift(newTask);
        this.renderTasks();
        this._closeModal();
    }
    
    // --- MANIPULAÇÃO DE TAREFAS ---
    _deleteTask(id) {
        this.tasks = this.tasks.filter(task => task.id !== id);
        this.renderTasks();
    }

    _toggleTaskCompletion(id) {
        const index = this.tasks.findIndex(t => t.id === id);

        if (index !== -1) {
            this.tasks[index].done = !this.tasks[index].done;

            this.renderTasks();
        }
    }

    _handleTaskAction(event) {
        const taskItem = event.target.closest('.task-item');
        if (!taskItem) return;

        const taskId = parseInt(taskItem.dataset.id);

        if (event.target.closest('.delete-task-btn')) {
            this._deleteTask(taskId);
        } 
        else if (
            event.target.classList.contains('task-checkbox') ||
            event.target.classList.contains('task-title') 
        ) {
          
            const checkbox = taskItem.querySelector('.task-checkbox');
            if (event.target.classList.contains('task-title') && checkbox) {
                checkbox.checked = !checkbox.checked;
            }
            this._toggleTaskCompletion(taskId);
        }
    }
    
    
    updateDailyProgress() {
        const total = this.tasks.length;
        const done = this.tasks.filter(t => t.done).length;

        const percent = total > 0 ? Math.round((done / total) * 100) : 0;

        if (this.selectors.porcetagemProgresso) {
            this.selectors.porcetagemProgresso.textContent = `${percent}%`;
        }

        
        if (this.selectors.progressChart) {
            this.selectors.progressChart.style.background = `
                radial-gradient(circle closest-side, white 65%, transparent 66% 100%),
                conic-gradient(var(--color-primary) ${percent}%, var(--color-light-gray) 0)
            `;
        }

        if (this.selectors.contagemTarefas) {
            this.selectors.contagemTarefas.textContent = `${done}/${total} tarefas concluídas`;
        }
    }
    
   
    _filterTasks(searchTerm) {
        const taskItems = document.querySelectorAll('.task-item');
        taskItems.forEach((item) => {
            
            if (item.closest('.task-list-elements').style.display !== 'none') {
                 const tituloDaTarefa = item.querySelector('.task-title').textContent.toLowerCase();
                const mostraTarefa = tituloDaTarefa.includes(searchTerm);

                item.style.display = mostraTarefa ? 'flex' : 'none';
            }
        });
    }

    _setupEventListeners() {
        
        this.selectors.adcBotao.addEventListener('click', () => this._openModal());
        this.selectors.cancelarBotao.addEventListener('click', () => this._closeModal());
        this.selectors.adicionarBotao.addEventListener('click', () => this._addNewTask());
        

        this.selectors.iconesTarefas.forEach(button => {
            button.addEventListener('click', () => this._handleCategorySelect(button));
        });

        
        this.selectors.taskListElements.addEventListener('click', (event) => this._handleTaskAction(event));

       
        this.selectors.searchInput.addEventListener('input', (event) => {
            const searchTerm = event.target.value.toLowerCase();
            this._filterTasks(searchTerm);
        });
    }
}


// ==========================================================
// 5. INICIALIZAÇÃO DA APLICAÇÃO (APP)
// ==========================================================

const App = {
    init: function() {
        const taskSelectors = {
            adcBotao: document.querySelector('.add-task-btn'),
            exibirModal: document.getElementById('addTaskModal'),
            cancelarBotao: document.querySelector('#addTaskModal .remove-adc button:first-child'),
            adicionarBotao: document.getElementById('adicionar'),
            iconesTarefas: document.querySelectorAll('.icones-tarefas button'),
            novaTarefaInput: document.getElementById('nova-tarefa'),
            iconesTarefasFieldset: document.querySelector('#addTaskModal .icones-tarefas'),

            
            emptyState: document.querySelector('.task-list-card .empty-state'),
            taskListElements: document.querySelector('.task-list-card .task-list-elements'),
            tasksCounter: document.querySelector('.task-list-card .contador-tasks'),
            searchInput: document.querySelector('.search-input'),

            
            progressChart: document.querySelector('.circular-chart'),
            porcetagemProgresso: document.querySelector('.progress-percentage'),
            contagemTarefas: document.querySelector('.tasks-done'),
        };

        const pomodoroSelectors = {
            displayTempo: document.querySelector(".timer-display h1"),
            botoesModo: document.querySelectorAll(".timer-tabs button"),
            btnStart: document.querySelector(".control-btn.primary"),
            btnPause: document.querySelector(".control-btn.secondary"),
        };
        

        this.taskManager = new TaskManager(taskSelectors);
        this.pomodoroTimer = new PomodoroTimer(
            pomodoroSelectors.displayTempo,
            pomodoroSelectors.botoesModo,
            pomodoroSelectors.btnStart,
            pomodoroSelectors.btnPause
        );

    
        this.pomodoroTimer.botoesModo.forEach(btn => {
            if (btn.getAttribute("data-mode") === "ongoing") {
                btn.classList.add("active");
            }
        });
    }
};

// Inicia a aplicação
document.addEventListener('DOMContentLoaded', () => App.init());
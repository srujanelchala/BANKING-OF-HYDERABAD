// Local Storage Keys
const STORAGE_KEYS = {
    USERS: 'bms_users',
    CURRENT_USER: 'bms_current_user',
    ACCOUNTS: 'bms_accounts',
    TRANSACTIONS: 'bms_transactions',
    THEME: 'bms_theme'
};

// Initialize data if not exists
function initStorage() {
    if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.ACCOUNTS)) {
        localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)) {
        localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify([]));
    }
}

// Get data from storage
function getUsers() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
}

function getAccounts() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.ACCOUNTS) || '[]');
}

function getTransactions() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS) || '[]');
}

function getCurrentUser() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER) || 'null');
}

// Save data to storage
function saveUsers(users) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}

function saveAccounts(accounts) {
    localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
}

function saveTransactions(transactions) {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
}

function setCurrentUser(user) {
    if (user) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
}

// Utility functions
function generateAccountNumber() {
    return 'ACC' + Date.now().toString().slice(-10);
}

function generateTransactionId() {
    return 'TXN' + Date.now().toString();
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function showMessage(message, type = 'success', elementId = 'authMessage') {
    const messageEl = document.getElementById(elementId);
    if (messageEl) {
        messageEl.textContent = message;
        messageEl.className = `message show ${type}`;
        setTimeout(() => {
            messageEl.classList.remove('show');
        }, 3000);
    }
}

// Theme Functions
function getTheme() {
    return localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
}

function setTheme(theme) {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    applyTheme(theme);
}

function applyTheme(theme) {
    const html = document.documentElement;
    if (theme === 'dark') {
        html.setAttribute('data-theme', 'dark');
    } else {
        html.removeAttribute('data-theme');
    }
    
    // Update toggle button icons
    const authToggle = document.getElementById('authThemeToggle');
    if (authToggle) {
        authToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
}

function toggleTheme() {
    const currentTheme = getTheme();
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
}

// Check if user is logged in
function checkAuth() {
    const currentUser = getCurrentUser();
    if (window.location.pathname.includes('dashboard.html')) {
        if (!currentUser) {
            window.location.href = 'index.html';
        }
    } else if (currentUser) {
        window.location.href = 'dashboard.html';
    }
}

// Authentication Functions
function register(name, email, password, accountType) {
    const users = getUsers();
    
    // Check if user already exists
    if (users.find(u => u.email === email)) {
        showMessage('Email already registered!', 'error');
        return false;
    }

    // Create new user
    const newUser = {
        id: Date.now().toString(),
        name,
        email,
        password, // In production, hash this!
        accountType,
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    // Create initial account
    const accountNumber = generateAccountNumber();
    const accounts = getAccounts();
    accounts.push({
        id: Date.now().toString(),
        userId: newUser.id,
        accountNumber,
        type: accountType,
        balance: 0,
        createdAt: new Date().toISOString()
    });
    saveAccounts(accounts);

    showMessage('Registration successful! Please login.', 'success');
    return true;
}

function login(email, password) {
    const users = getUsers();
    const user = users.find(u => u.email === email && u.password === password);

    if (!user) {
        showMessage('Invalid email or password!', 'error');
        return false;
    }

    setCurrentUser(user);
    window.location.href = 'dashboard.html';
    return true;
}

function logout() {
    setCurrentUser(null);
    window.location.href = 'index.html';
}

// Account Functions
function getUserAccounts(userId) {
    const accounts = getAccounts();
    return accounts.filter(acc => acc.userId === userId);
}

function getAccountById(accountId) {
    const accounts = getAccounts();
    return accounts.find(acc => acc.id === accountId);
}

function updateAccountBalance(accountId, amount, operation = 'add') {
    const accounts = getAccounts();
    const account = accounts.find(acc => acc.id === accountId);
    
    if (!account) return false;

    if (operation === 'add') {
        account.balance += amount;
    } else if (operation === 'subtract') {
        if (account.balance < amount) {
            return false; // Insufficient funds
        }
        account.balance -= amount;
    }

    saveAccounts(accounts);
    return true;
}

function createAccount(userId, type, initialDeposit = 0) {
    const accounts = getAccounts();
    const accountNumber = generateAccountNumber();
    
    const newAccount = {
        id: Date.now().toString(),
        userId,
        accountNumber,
        type,
        balance: initialDeposit,
        createdAt: new Date().toISOString()
    };

    accounts.push(newAccount);
    saveAccounts(accounts);

    // Create initial deposit transaction if amount > 0
    if (initialDeposit > 0) {
        createTransaction(userId, accountNumber, 'deposit', initialDeposit, 'Initial deposit');
    }

    return newAccount;
}

// Transaction Functions
function createTransaction(userId, accountNumber, type, amount, description = '') {
    const transactions = getTransactions();
    
    const transaction = {
        id: generateTransactionId(),
        userId,
        accountNumber,
        type,
        amount,
        description,
        date: new Date().toISOString()
    };

    transactions.push(transaction);
    saveTransactions(transactions);
    return transaction;
}

function getUserTransactions(userId) {
    const transactions = getTransactions();
    const userAccounts = getUserAccounts(userId);
    const accountNumbers = userAccounts.map(acc => acc.accountNumber);
    
    return transactions.filter(txn => 
        accountNumbers.includes(txn.accountNumber)
    ).sort((a, b) => new Date(b.date) - new Date(a.date));
}

// Dashboard Functions
function loadDashboard() {
    const currentUser = getCurrentUser();
    if (!currentUser) return;

    // Update user info
    const userInfoEl = document.getElementById('userInfo');
    if (userInfoEl) {
        userInfoEl.textContent = `Welcome, ${currentUser.name}`;
    }

    // Load overview
    loadOverview();
    
    // Load accounts dropdowns
    loadAccountDropdowns();
    
    // Load accounts page
    loadAccountsPage();
    
    // Load transactions page
    loadTransactionsPage();
    
    // Load profile page
    loadProfilePage();
}

function loadOverview() {
    const currentUser = getCurrentUser();
    const accounts = getUserAccounts(currentUser.id);
    const transactions = getUserTransactions(currentUser.id);
    
    // Calculate total balance
    const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
    const balanceEl = document.getElementById('totalBalance');
    if (balanceEl) balanceEl.textContent = formatCurrency(totalBalance);
    
    // Account count
    const accountCountEl = document.getElementById('accountCount');
    if (accountCountEl) accountCountEl.textContent = accounts.length;
    
    // This month transactions
    const now = new Date();
    const thisMonthTransactions = transactions.filter(txn => {
        const txnDate = new Date(txn.date);
        return txnDate.getMonth() === now.getMonth() && 
               txnDate.getFullYear() === now.getFullYear();
    });
    const monthTxnEl = document.getElementById('monthTransactions');
    if (monthTxnEl) monthTxnEl.textContent = thisMonthTransactions.length;
    
    // Recent transactions
    const recentTransactions = transactions.slice(0, 5);
    const recentTxnListEl = document.getElementById('recentTransactionsList');
    if (recentTxnListEl) {
        if (recentTransactions.length === 0) {
            recentTxnListEl.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📭</div><h3>No transactions yet</h3><p>Start by making a deposit or transfer</p></div>';
        } else {
            recentTxnListEl.innerHTML = recentTransactions.map(txn => 
                createTransactionHTML(txn)
            ).join('');
        }
    }
}

function loadAccountsPage() {
    const currentUser = getCurrentUser();
    const accounts = getUserAccounts(currentUser.id);
    const accountsListEl = document.getElementById('accountsList');
    
    if (accountsListEl) {
        if (accounts.length === 0) {
            accountsListEl.innerHTML = '<div class="empty-state"><div class="empty-state-icon">💳</div><h3>No accounts yet</h3><p>Create your first account to get started</p></div>';
        } else {
            accountsListEl.innerHTML = accounts.map(acc => `
                <div class="account-card">
                    <div class="account-header">
                        <div>
                            <div class="account-type">${acc.type} Account</div>
                            <div class="account-number">${acc.accountNumber}</div>
                        </div>
                        <span class="account-status">Active</span>
                    </div>
                    <div class="account-balance">${formatCurrency(acc.balance)}</div>
                    <div style="font-size: 12px; color: var(--text-secondary);">
                        Created: ${formatDate(acc.createdAt)}
                    </div>
                </div>
            `).join('');
        }
    }
}

function loadTransactionsPage() {
    const currentUser = getCurrentUser();
    let transactions = getUserTransactions(currentUser.id);
    
    const filterEl = document.getElementById('transactionFilter');
    if (filterEl) {
        filterEl.addEventListener('change', (e) => {
            const filter = e.target.value;
            if (filter === 'all') {
                transactions = getUserTransactions(currentUser.id);
            } else {
                transactions = getUserTransactions(currentUser.id).filter(txn => txn.type === filter);
            }
            displayTransactions(transactions);
        });
    }
    
    displayTransactions(transactions);
}

function displayTransactions(transactions) {
    const transactionsListEl = document.getElementById('allTransactionsList');
    if (transactionsListEl) {
        if (transactions.length === 0) {
            transactionsListEl.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📭</div><h3>No transactions found</h3><p>Your transaction history will appear here</p></div>';
        } else {
            transactionsListEl.innerHTML = transactions.map(txn => 
                createTransactionHTML(txn)
            ).join('');
        }
    }
}

function createTransactionHTML(txn) {
    const isPositive = txn.type === 'deposit' || (txn.type === 'transfer' && txn.description.includes('Received'));
    const typeLabels = {
        deposit: 'Deposit',
        withdraw: 'Withdrawal',
        transfer: 'Transfer'
    };
    
    return `
        <div class="transaction-item">
            <div class="transaction-info">
                <div class="transaction-type">${typeLabels[txn.type] || txn.type}</div>
                <div class="transaction-details">${txn.description || 'No description'}</div>
                <div class="transaction-details">Account: ${txn.accountNumber}</div>
                <div class="transaction-date">${formatDate(txn.date)}</div>
            </div>
            <div class="transaction-amount ${isPositive ? 'positive' : 'negative'}">
                ${isPositive ? '+' : '-'}${formatCurrency(txn.amount)}
            </div>
        </div>
    `;
}

function loadAccountDropdowns() {
    const currentUser = getCurrentUser();
    const accounts = getUserAccounts(currentUser.id);
    
    const selectIds = ['fromAccount', 'toAccount', 'depositAccount', 'withdrawAccount'];
    selectIds.forEach(selectId => {
        const selectEl = document.getElementById(selectId);
        if (selectEl) {
            selectEl.innerHTML = '<option value="">Select Account</option>' +
                accounts.map(acc => 
                    `<option value="${acc.id}">${acc.accountNumber} (${acc.type}) - ${formatCurrency(acc.balance)}</option>`
                ).join('');
        }
    });
}

function loadProfilePage() {
    const currentUser = getCurrentUser();
    
    const profileNameEl = document.getElementById('profileName');
    const profileEmailEl = document.getElementById('profileEmail');
    const profileNameInputEl = document.getElementById('profileNameInput');
    const profileEmailInputEl = document.getElementById('profileEmailInput');
    const avatarCircleEl = document.getElementById('avatarCircle');
    
    if (profileNameEl) profileNameEl.textContent = currentUser.name;
    if (profileEmailEl) profileEmailEl.textContent = currentUser.email;
    if (profileNameInputEl) profileNameInputEl.value = currentUser.name;
    if (profileEmailInputEl) profileEmailInputEl.value = currentUser.email;
    if (avatarCircleEl) {
        const initials = currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
        avatarCircleEl.textContent = initials;
    }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    initStorage();
    
    // Load and apply theme
    const savedTheme = getTheme();
    applyTheme(savedTheme);
    
    // Theme toggle for auth page
    const authThemeToggle = document.getElementById('authThemeToggle');
    if (authThemeToggle) {
        authThemeToggle.addEventListener('click', toggleTheme);
    }
    
    // Theme toggle for dashboard
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }
    
    checkAuth();

    // Auth page handlers
    if (document.getElementById('loginForm')) {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.dataset.tab;
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(`${tab}-form`).classList.add('active');
            });
        });

        // Login form
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            login(email, password);
        });

        // Register form
        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('regName').value;
            const email = document.getElementById('regEmail').value;
            const password = document.getElementById('regPassword').value;
            const accountType = document.getElementById('regAccountType').value;
            
            if (register(name, email, password, accountType)) {
                setTimeout(() => {
                    document.querySelector('.tab-btn[data-tab="login"]').click();
                    document.getElementById('loginEmail').value = email;
                }, 1000);
            }
        });
    }

    // Dashboard handlers
    if (document.getElementById('logoutBtn')) {
        loadDashboard();

        // Logout
        document.getElementById('logoutBtn').addEventListener('click', logout);

        // Menu navigation
        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.dataset.page;
                
                // Update active menu item
                document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
                item.classList.add('active');
                
                // Show corresponding page
                document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
                document.getElementById(`${page}-page`).classList.add('active');
                
                // Reload data if needed
                if (page === 'overview') loadOverview();
                if (page === 'accounts') loadAccountsPage();
                if (page === 'transactions') loadTransactionsPage();
                if (page === 'profile') loadProfilePage();
            });
        });

        // Transfer form
        document.getElementById('transferForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const fromAccountId = document.getElementById('fromAccount').value;
            const toAccountId = document.getElementById('toAccount').value;
            const amount = parseFloat(document.getElementById('transferAmount').value);
            const description = document.getElementById('transferDescription').value || 'Transfer';

            if (fromAccountId === toAccountId) {
                showMessage('Cannot transfer to the same account!', 'error', 'dashboardMessage');
                return;
            }

            const fromAccount = getAccountById(fromAccountId);
            const toAccount = getAccountById(toAccountId);

            if (!fromAccount || !toAccount) {
                showMessage('Invalid account selected!', 'error', 'dashboardMessage');
                return;
            }

            if (fromAccount.balance < amount) {
                showMessage('Insufficient funds!', 'error', 'dashboardMessage');
                return;
            }

            // Update balances
            updateAccountBalance(fromAccountId, amount, 'subtract');
            updateAccountBalance(toAccountId, amount, 'add');

            // Create transactions
            const currentUser = getCurrentUser();
            createTransaction(currentUser.id, fromAccount.accountNumber, 'transfer', amount, `Transfer to ${toAccount.accountNumber} - ${description}`);
            createTransaction(currentUser.id, toAccount.accountNumber, 'transfer', amount, `Received from ${fromAccount.accountNumber} - ${description}`);

            showMessage('Transfer successful!', 'success', 'dashboardMessage');
            document.getElementById('transferForm').reset();
            loadAccountDropdowns();
            loadOverview();
            loadAccountsPage();
        });

        // Deposit form
        document.getElementById('depositForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const accountId = document.getElementById('depositAccount').value;
            const amount = parseFloat(document.getElementById('depositAmount').value);
            const description = document.getElementById('depositDescription').value || 'Deposit';

            const account = getAccountById(accountId);
            if (!account) {
                showMessage('Invalid account selected!', 'error', 'dashboardMessage');
                return;
            }

            updateAccountBalance(accountId, amount, 'add');
            const currentUser = getCurrentUser();
            createTransaction(currentUser.id, account.accountNumber, 'deposit', amount, description);

            showMessage('Deposit successful!', 'success', 'dashboardMessage');
            document.getElementById('depositForm').reset();
            loadAccountDropdowns();
            loadOverview();
            loadAccountsPage();
        });

        // Withdraw form
        document.getElementById('withdrawForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const accountId = document.getElementById('withdrawAccount').value;
            const amount = parseFloat(document.getElementById('withdrawAmount').value);
            const description = document.getElementById('withdrawDescription').value || 'Withdrawal';

            const account = getAccountById(accountId);
            if (!account) {
                showMessage('Invalid account selected!', 'error', 'dashboardMessage');
                return;
            }

            if (account.balance < amount) {
                showMessage('Insufficient funds!', 'error', 'dashboardMessage');
                return;
            }

            if (!updateAccountBalance(accountId, amount, 'subtract')) {
                showMessage('Insufficient funds!', 'error', 'dashboardMessage');
                return;
            }

            const currentUser = getCurrentUser();
            createTransaction(currentUser.id, account.accountNumber, 'withdraw', amount, description);

            showMessage('Withdrawal successful!', 'success', 'dashboardMessage');
            document.getElementById('withdrawForm').reset();
            loadAccountDropdowns();
            loadOverview();
            loadAccountsPage();
        });

        // Create account modal
        const createAccountBtn = document.getElementById('createAccountBtn');
        const createAccountModal = document.getElementById('createAccountModal');
        const closeModal = document.querySelector('.close-modal');

        if (createAccountBtn) {
            createAccountBtn.addEventListener('click', () => {
                createAccountModal.classList.add('show');
            });
        }

        if (closeModal) {
            closeModal.addEventListener('click', () => {
                createAccountModal.classList.remove('show');
            });
        }

        window.addEventListener('click', (e) => {
            if (e.target === createAccountModal) {
                createAccountModal.classList.remove('show');
            }
        });

        // Create account form
        document.getElementById('createAccountForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const accountType = document.getElementById('newAccountType').value;
            const initialDeposit = parseFloat(document.getElementById('initialDeposit').value) || 0;

            const currentUser = getCurrentUser();
            createAccount(currentUser.id, accountType, initialDeposit);

            showMessage('Account created successfully!', 'success', 'dashboardMessage');
            createAccountModal.classList.remove('show');
            document.getElementById('createAccountForm').reset();
            loadAccountDropdowns();
            loadOverview();
            loadAccountsPage();
        });

        // Profile form
        document.getElementById('profileForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const users = getUsers();
            const currentUser = getCurrentUser();
            const user = users.find(u => u.id === currentUser.id);

            if (!user) return;

            const newName = document.getElementById('profileNameInput').value;
            const newEmail = document.getElementById('profileEmailInput').value;
            const newPassword = document.getElementById('profilePassword').value;

            // Check if email is already taken by another user
            if (newEmail !== user.email && users.find(u => u.email === newEmail && u.id !== user.id)) {
                showMessage('Email already taken!', 'error', 'dashboardMessage');
                return;
            }

            user.name = newName;
            user.email = newEmail;
            if (newPassword) {
                user.password = newPassword;
            }

            saveUsers(users);
            setCurrentUser(user);
            loadProfilePage();
            showMessage('Profile updated successfully!', 'success', 'dashboardMessage');
        });
    }
});


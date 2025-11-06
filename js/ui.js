/**
 * UI Controller
 * Handles all UI interactions and updates
 */

export class UIController {
    constructor(state) {
        this.state = state;
        this.elements = {};
        this.init();
    }

    /**
     * Initialize UI elements and event listeners
     */
    init() {
        // Cache DOM elements
        this.elements = {
            welcomeSection: document.getElementById('welcomeSection'),
            dashboard: document.getElementById('dashboard'),
            connectMetamask: document.getElementById('connectMetamask'),
            connectPhantom: document.getElementById('connectPhantom'),
            disconnectBtn: document.getElementById('disconnectBtn'),
            connectedWalletIcon: document.getElementById('connectedWalletIcon'),
            connectedWalletName: document.getElementById('connectedWalletName'),
            connectedAddress: document.getElementById('connectedAddress'),
            balanceAmount: document.getElementById('balanceAmount'),
            balanceCurrency: document.getElementById('balanceCurrency'),
            balanceUsd: document.getElementById('balanceUsd'),
            transactionForm: document.getElementById('transactionForm'),
            recipientAddress: document.getElementById('recipientAddress'),
            amount: document.getElementById('amount'),
            transactionList: document.getElementById('transactionList'),
            loadingOverlay: document.getElementById('loadingOverlay'),
            loadingText: document.getElementById('loadingText'),
            toastContainer: document.getElementById('toastContainer'),
            networkSelect: document.getElementById('networkSelect')
        };

        // Subscribe to state changes
        this.state.subscribe(this.handleStateChange.bind(this));

        // Set up event listeners
        this.setupEventListeners();
    }

    /**
     * Set up event listeners
     */
    setupEventListeners() {
        // Wallet connection buttons
        this.elements.connectMetamask?.addEventListener('click', () => {
            window.dispatchEvent(new CustomEvent('connectWallet', { detail: { type: 'metamask' } }));
        });

        // Phantom connect button
        const phantomBtn = document.getElementById('phantom-connect');
        phantomBtn?.addEventListener('click', () => {
            // Check if Phantom is installed
            if (!window.solana || !window.solana.isPhantom) {
                this.showPhantomInstallModal();
                return;
            }
            
            window.dispatchEvent(new CustomEvent('connectWallet', { 
                detail: { type: 'phantom' } 
            }));
        });

        // Disconnect button
        this.elements.disconnectBtn?.addEventListener('click', () => {
            window.dispatchEvent(new CustomEvent('disconnectWallet'));
        });

        // Transaction form
        this.elements.transactionForm?.addEventListener('submit', (e) => {
            e.preventDefault();
            const recipient = this.elements.recipientAddress.value.trim();
            const amount = parseFloat(this.elements.amount.value);

            if (!recipient || !amount || amount <= 0) {
                this.showToast('Por favor completa todos los campos correctamente', 'error');
                return;
            }

            window.dispatchEvent(new CustomEvent('sendTransaction', {
                detail: { recipient, amount }
            }));
        });

        // Network selector
        this.elements.networkSelect?.addEventListener('change', (e) => {
            window.dispatchEvent(new CustomEvent('networkChanged', {
                detail: { network: e.target.value }
            }));
        });
    }

    /**
     * Handle state changes
     */
    handleStateChange(newState, prevState) {
        // Update loading state
        if (newState.isLoading !== prevState.isLoading) {
            this.updateLoadingState(newState.isLoading, newState.loadingMessage);
        }

        // Update connection state
        if (newState.isConnected !== prevState.isConnected) {
            this.updateConnectionState(newState.isConnected);
        }

        // Update wallet info
        if (newState.address !== prevState.address || newState.walletType !== prevState.walletType) {
            this.updateWalletInfo(newState);
        }

        // Update balance
        if (newState.balance !== prevState.balance || newState.currency !== prevState.currency) {
            this.updateBalance(newState.balance, newState.currency);
        }

        // Update transactions
        if (newState.transactions !== prevState.transactions) {
            this.updateTransactionList(newState.transactions);
        }

        // Handle errors
        if (newState.error && newState.error !== prevState.error) {
            this.showToast(newState.error, 'error');
        }
    }

    /**
     * Update loading state
     */
    updateLoadingState(isLoading, message = 'Cargando...') {
        if (isLoading) {
            this.elements.loadingOverlay.style.display = 'flex';
            this.elements.loadingText.textContent = message;
        } else {
            this.elements.loadingOverlay.style.display = 'none';
        }
    }

    /**
     * Update connection state
     */
    updateConnectionState(isConnected) {
        if (isConnected) {
            this.elements.welcomeSection.style.display = 'none';
            this.elements.dashboard.style.display = 'block';
        } else {
            this.elements.welcomeSection.style.display = 'flex';
            this.elements.dashboard.style.display = 'none';
            this.clearForm();
        }
    }

    /**
     * Update wallet info display
     */
    updateWalletInfo(state) {
        if (state.isConnected && state.address) {
            this.elements.connectedWalletIcon.src = state.walletType === 'metamask' 
                ? 'https://upload.wikimedia.org/wikipedia/commons/3/36/MetaMask_Fox.svg'
                : 'https://phantom.app/img/meta/phantom-icon.svg';
            
            this.elements.connectedWalletName.textContent = state.walletType === 'metamask' ? 'MetaMask' : 'Phantom';
            this.elements.connectedAddress.textContent = this.formatAddress(state.address, state.walletType);
        }
    }

    /**
     * Update balance display
     */
    updateBalance(balance, currency) {
        this.elements.balanceAmount.textContent = balance.toFixed(4);
        this.elements.balanceCurrency.textContent = currency;
        
        // Mock USD conversion (in a real app, you'd fetch from an API)
        const usdRate = currency === 'ETH' ? 2000 : 20; // Mock rates
        const usdValue = balance * usdRate;
        this.elements.balanceUsd.textContent = `$${usdValue.toFixed(2)} USD`;
    }

    /**
     * Update transaction list
     */
    updateTransactionList(transactions) {
        const container = this.elements.transactionList;
        
        if (transactions.length === 0) {
            container.innerHTML = '<p class=\"no-transactions\">No hay transacciones recientes</p>';
            return;
        }

        container.innerHTML = transactions.map(tx => `
            <div class=\"transaction-item ${tx.status || 'pending'}\">
                <div class=\"transaction-info\">
                    <div class=\"transaction-type\">
                        <i class=\"fas fa-${tx.type === 'send' ? 'arrow-up' : 'arrow-down'}\"></i>
                        ${tx.type === 'send' ? 'Enviado' : 'Recibido'}
                    </div>
                    <div class=\"transaction-address\">
                        ${this.formatAddress(tx.address, this.state.getState().walletType)}
                    </div>
                    <div class=\"transaction-time\">
                        ${new Date(tx.timestamp).toLocaleString()}
                    </div>
                </div>
                <div class=\"transaction-amount\">
                    <span class=\"amount ${tx.type === 'send' ? 'negative' : 'positive'}\">
                        ${tx.type === 'send' ? '-' : '+'}${tx.amount} ${tx.currency}
                    </span>
                    <div class=\"transaction-status ${tx.status || 'pending'}\">
                        ${this.getStatusText(tx.status)}
                    </div>
                </div>
            </div>
        `).join('');
    }

    /**
     * Show toast notification
     */
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div class=\"toast-content\">
                <i class=\"fas fa-${this.getToastIcon(type)}\"></i>
                <span>${message}</span>
            </div>
        `;

        this.elements.toastContainer.appendChild(toast);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 5000);

        // Allow manual close
        toast.addEventListener('click', () => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        });
    }

    /**
     * Get toast icon based on type
     */
    getToastIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || icons.info;
    }

    /**
     * Get status text
     */
    getStatusText(status) {
        const statusTexts = {
            pending: 'Pendiente',
            confirmed: 'Confirmado',
            failed: 'Fallido'
        };
        return statusTexts[status] || 'Pendiente';
    }

    /**
     * Format address for display
     */
    formatAddress(address, walletType) {
        if (!address) return '';
        
        if (walletType === 'metamask') {
            return `${address.slice(0, 6)}...${address.slice(-4)}`;
        } else {
            return `${address.slice(0, 8)}...${address.slice(-8)}`;
        }
    }

    /**
     * Clear transaction form
     */
    clearForm() {
        this.elements.recipientAddress.value = '';
        this.elements.amount.value = '';
    }

    /**
     * Set form loading state
     */
    setFormLoading(isLoading) {
        const submitBtn = this.elements.transactionForm.querySelector('button[type=\"submit\"]');
        const inputs = this.elements.transactionForm.querySelectorAll('input');
        
        inputs.forEach(input => {
            input.disabled = isLoading;
        });
        
        if (isLoading) {
            submitBtn.innerHTML = '<i class=\"fas fa-spinner fa-spin\"></i> Enviando...';
            submitBtn.disabled = true;
        } else {
            submitBtn.innerHTML = '<i class=\"fas fa-paper-plane\"></i> Enviar';
            submitBtn.disabled = false;
        }
    }

    /**
     * Update network selector
     */
    updateNetworkSelector(walletType) {
        if (walletType === 'metamask') {
            this.elements.networkSelect.innerHTML = `
                <option value=\"ethereum\">Ethereum (ETH)</option>
                <option value=\"polygon\">Polygon (MATIC)</option>
                <option value=\"bsc\">BSC (BNB)</option>
            `;
        } else {
            this.elements.networkSelect.innerHTML = `
                <option value=\"solana\">Solana (SOL)</option>
            `;
        }
    }

    /**
     * Show Phantom installation modal
     */
    showPhantomInstallModal() {
        // Create modal backdrop
        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop';
        backdrop.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
        `;
        
        // Create modal
        const modal = document.createElement('div');
        modal.className = 'phantom-install-modal';
        modal.style.cssText = `
            background: white;
            border-radius: 12px;
            padding: 0;
            max-width: 500px;
            width: 90%;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
            position: relative;
        `;
        
        modal.innerHTML = `
            <div class="modal-header" style="padding: 24px; border-bottom: 1px solid #eee; text-align: center;">
                <button class="modal-close" style="position: absolute; top: 16px; right: 16px; background: none; border: none; font-size: 24px; cursor: pointer; color: #666;">&times;</button>
                <div style="display: flex; align-items: center; justify-content: center; gap: 12px;">
                    <div style="width: 48px; height: 48px; background: linear-gradient(135deg, #4c1d95, #7c3aed); border-radius: 12px; display: flex; align-items: center; justify-content: center;">
                        <div style="color: white; font-size: 24px; font-weight: bold;">P</div>
                    </div>
                    <h2 style="margin: 0; color: #1f2937; font-size: 24px;">Instalar Phantom</h2>
                </div>
            </div>
            <div class="modal-body" style="padding: 24px;">
                <p style="text-align: center; color: #6b7280; margin-bottom: 24px;">
                    Para conectar con Phantom necesitas instalar la extensión del navegador.
                </p>
                <div class="install-steps">
                    <div class="step" style="display: flex; align-items: center; gap: 16px; margin-bottom: 16px; padding: 12px; background: #f9fafb; border-radius: 8px;">
                        <span style="background: #4c1d95; color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: bold;">1</span>
                        <span style="color: #374151;">Haz clic en "Descargar Phantom"</span>
                    </div>
                    <div class="step" style="display: flex; align-items: center; gap: 16px; margin-bottom: 16px; padding: 12px; background: #f9fafb; border-radius: 8px;">
                        <span style="background: #4c1d95; color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: bold;">2</span>
                        <span style="color: #374151;">Instala la extensión en tu navegador</span>
                    </div>
                    <div class="step" style="display: flex; align-items: center; gap: 16px; margin-bottom: 16px; padding: 12px; background: #f9fafb; border-radius: 8px;">
                        <span style="background: #4c1d95; color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: bold;">3</span>
                        <span style="color: #374151;">Crea o importa tu wallet</span>
                    </div>
                    <div class="step" style="display: flex; align-items: center; gap: 16px; margin-bottom: 0; padding: 12px; background: #f9fafb; border-radius: 8px;">
                        <span style="background: #4c1d95; color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: bold;">4</span>
                        <span style="color: #374151;">¡Regresa aquí para conectar!</span>
                    </div>
                </div>
            </div>
            <div class="modal-footer" style="padding: 24px; border-top: 1px solid #eee; display: flex; gap: 12px; justify-content: flex-end;">
                <button class="btn-cancel" style="padding: 12px 24px; border: 1px solid #d1d5db; background: white; color: #374151; border-radius: 8px; cursor: pointer; font-size: 14px;">Cancelar</button>
                <a href="https://phantom.app/" target="_blank" class="btn-primary" style="padding: 12px 24px; background: linear-gradient(135deg, #4c1d95, #7c3aed); color: white; border-radius: 8px; text-decoration: none; font-size: 14px; font-weight: 500;">
                    Descargar Phantom
                </a>
            </div>
        `;
        
        backdrop.appendChild(modal);
        document.body.appendChild(backdrop);
        
        // Close handlers
        const closeModal = () => backdrop.remove();
        
        modal.querySelector('.modal-close').addEventListener('click', closeModal);
        modal.querySelector('.btn-cancel').addEventListener('click', closeModal);
        
        // Close on backdrop click
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) {
                closeModal();
            }
        });
    }
}
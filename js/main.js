/**
 * Orbix Wallet - Main Application Controller
 * Multi-chain wallet connector supporting Phantom (Solana) and MetaMask (Ethereum)
 */

import { MetaMaskWallet } from './metamask.js';
import { PhantomWallet } from './phantom.js';
import { WalletState } from './state.js';
import { UIController } from './ui.js';
import { DashboardController } from './dashboard.js';

class OrbixWallet {
    constructor() {
        this.metaMaskWallet = new MetaMaskWallet();
        this.phantomWallet = new PhantomWallet();
        this.state = new WalletState();
        this.ui = new UIController(this.state);
        this.dashboard = null;
        
        this.currentWallet = null;
        this.balanceUpdateInterval = null;
        
        this.init();
    }

    /**
     * Initialize the application
     */
    init() {
        console.log('🚀 Orbix Wallet initialized');
        
        // Set up global event listeners
        this.setupEventListeners();
        
        // Check for existing connections
        this.checkExistingConnections();
        
        // Set up periodic balance updates
        this.setupBalanceUpdates();
    }

    /**
     * Set up event listeners
     */
    setupEventListeners() {
        // Wallet connection events
        window.addEventListener('connectWallet', this.handleConnectWallet.bind(this));
        window.addEventListener('disconnectWallet', this.handleDisconnectWallet.bind(this));
        window.addEventListener('sendTransaction', this.handleSendTransaction.bind(this));
        window.addEventListener('networkChanged', this.handleNetworkChanged.bind(this));

        // Wallet-specific events
        window.addEventListener('walletDisconnected', this.handleWalletDisconnected.bind(this));
        window.addEventListener('walletAccountChanged', this.handleAccountChanged.bind(this));
        window.addEventListener('walletChainChanged', this.handleChainChanged.bind(this));

        // Handle page visibility changes
        document.addEventListener('visibilitychange', this.handleVisibilityChange.bind(this));
    }

    /**
     * Connect to a specific wallet
     */
    async handleConnectWallet(event) {
        const { type } = event.detail;
        
        try {
            this.state.setLoading(true, `Conectando con ${type === 'metamask' ? 'MetaMask' : 'Phantom'}...`);
            
            let wallet, result;
            
            if (type === 'metamask') {
                wallet = this.metaMaskWallet;
                result = await wallet.connect();
            } else if (type === 'phantom') {
                wallet = this.phantomWallet;
                result = await wallet.connect();
            } else {
                throw new Error('Tipo de wallet no soportado');
            }

            // Update state
            this.currentWallet = wallet;
            this.state.setWalletConnection(type, wallet, result.address);
            
            // Update UI network selector
            this.ui.updateNetworkSelector(type);
            
            // Initialize dashboard
            if (!this.dashboard) {
                this.dashboard = new DashboardController(wallet, this.ui);
            }
            
            // Get initial balance
            await this.updateBalance();
            
            // Get recent transactions (for Phantom)
            if (type === 'phantom') {
                await this.updateTransactionHistory();
            }
            
            this.ui.showToast(`Conectado exitosamente con ${result.name}`, 'success');
            
        } catch (error) {
            console.error('Connection error:', error);
            this.state.setError(error.message);
            this.ui.showToast(error.message, 'error');
        } finally {
            this.state.setLoading(false);
        }
    }

    /**
     * Disconnect from current wallet
     */
    async handleDisconnectWallet() {
        try {
            this.state.setLoading(true, 'Desconectando...');
            
            if (this.currentWallet) {
                await this.currentWallet.disconnect();
            }
            
            this.currentWallet = null;
            this.state.reset();
            
            // Destroy dashboard
            if (this.dashboard) {
                this.dashboard.destroy();
                this.dashboard = null;
            }
            
            // Clear balance update interval
            if (this.balanceUpdateInterval) {
                clearInterval(this.balanceUpdateInterval);
                this.balanceUpdateInterval = null;
            }
            
            this.ui.showToast('Wallet desconectada', 'info');
            
        } catch (error) {
            console.error('Disconnect error:', error);
            this.state.setError(error.message);
        } finally {
            this.state.setLoading(false);
        }
    }

    /**
     * Send transaction
     */
    async handleSendTransaction(event) {
        const { recipient, amount } = event.detail;
        const currentState = this.state.getState();
        
        if (!this.currentWallet || !currentState.isConnected) {
            this.ui.showToast('No hay wallet conectada', 'error');
            return;
        }

        try {
            // Validate address format
            if (currentState.walletType === 'metamask' && !this.metaMaskWallet.isValidAddress(recipient)) {
                throw new Error('Dirección de Ethereum inválida');
            } else if (currentState.walletType === 'phantom' && !this.phantomWallet.isValidAddress(recipient)) {
                throw new Error('Dirección de Solana inválida');
            }

            // Check balance
            if (amount > currentState.balance) {
                throw new Error('Balance insuficiente');
            }

            this.state.setLoading(true, 'Enviando transacción...');
            this.ui.setFormLoading(true);

            // Send transaction
            const signature = await this.currentWallet.sendTransaction(recipient, amount);
            
            // Add to transaction history
            const transaction = {
                signature,
                type: 'send',
                address: recipient,
                amount,
                currency: currentState.currency,
                timestamp: Date.now(),
                status: 'pending'
            };
            
            this.state.addTransaction(transaction);
            
            // Clear form
            this.ui.clearForm();
            
            // Update balance
            await this.updateBalance();
            
            this.ui.showToast(`Transacción enviada. Hash: ${signature.slice(0, 16)}...`, 'success');
            
            // Monitor transaction status
            this.monitorTransaction(signature);
            
        } catch (error) {
            console.error('Transaction error:', error);
            this.ui.showToast(error.message, 'error');
        } finally {
            this.state.setLoading(false);
            this.ui.setFormLoading(false);
        }
    }

    /**
     * Handle network change
     */
    async handleNetworkChanged(event) {
        const { network } = event.detail;
        console.log('Network changed:', network);
        
        // Update balance when network changes
        if (this.currentWallet) {
            await this.updateBalance();
        }
    }

    /**
     * Handle wallet disconnection events
     */
    handleWalletDisconnected(event) {
        const { wallet } = event.detail;
        console.log(`${wallet} disconnected`);
        
        this.currentWallet = null;
        this.state.reset();
        
        if (this.balanceUpdateInterval) {
            clearInterval(this.balanceUpdateInterval);
            this.balanceUpdateInterval = null;
        }
        
        this.ui.showToast(`${wallet} desconectada`, 'info');
    }

    /**
     * Handle account changes
     */
    async handleAccountChanged(event) {
        const { wallet, account } = event.detail;
        console.log(`${wallet} account changed:`, account);
        
        const currentState = this.state.getState();
        if (currentState.address !== account) {
            this.state.setState({ address: account });
            await this.updateBalance();
            this.ui.showToast('Cuenta cambiada', 'info');
        }
    }

    /**
     * Handle chain changes (MetaMask)
     */
    async handleChainChanged(event) {
        const { wallet, chainId } = event.detail;
        console.log(`${wallet} chain changed:`, chainId);
        
        await this.updateBalance();
        this.ui.showToast('Red cambiada', 'info');
    }

    /**
     * Update balance
     */
    async updateBalance() {
        if (!this.currentWallet) return;
        
        try {
            const balance = await this.currentWallet.getBalance();
            this.state.setBalance(balance);
        } catch (error) {
            console.error('Error updating balance:', error);
            this.state.setError('Error al obtener el balance');
        }
    }

    /**
     * Update transaction history
     */
    async updateTransactionHistory() {
        if (!this.currentWallet || this.state.getState().walletType !== 'phantom') return;
        
        try {
            const transactions = await this.phantomWallet.getRecentTransactions(5);
            const formattedTransactions = transactions.map(tx => ({
                signature: tx.signature,
                type: 'unknown', // Would need to analyze transaction details
                address: 'unknown',
                amount: 0,
                currency: 'SOL',
                timestamp: tx.blockTime * 1000,
                status: tx.confirmationStatus === 'finalized' ? 'confirmed' : 'pending'
            }));
            
            this.state.setState({ transactions: formattedTransactions });
        } catch (error) {
            console.error('Error updating transaction history:', error);
        }
    }

    /**
     * Monitor transaction status
     */
    async monitorTransaction(signature) {
        const maxAttempts = 30; // 30 attempts = ~5 minutes
        let attempts = 0;
        
        const checkStatus = async () => {
            try {
                attempts++;
                
                let transaction;
                if (this.state.getState().walletType === 'metamask') {
                    transaction = await this.metaMaskWallet.getTransaction(signature);
                } else {
                    transaction = await this.phantomWallet.getTransaction(signature);
                }
                
                if (transaction) {
                    this.state.updateTransaction(signature, { status: 'confirmed' });
                    this.ui.showToast('Transacción confirmada', 'success');
                    return;
                }
                
                if (attempts < maxAttempts) {
                    setTimeout(checkStatus, 10000); // Check every 10 seconds
                } else {
                    this.state.updateTransaction(signature, { status: 'failed' });
                    this.ui.showToast('No se pudo confirmar la transacción', 'warning');
                }
                
            } catch (error) {
                if (attempts < maxAttempts) {
                    setTimeout(checkStatus, 10000);
                } else {
                    this.state.updateTransaction(signature, { status: 'failed' });
                }
            }
        };
        
        // Start monitoring after 10 seconds
        setTimeout(checkStatus, 10000);
    }

    /**
     * Set up periodic balance updates
     */
    setupBalanceUpdates() {
        // Update balance every 30 seconds when connected
        this.state.subscribe((newState, prevState) => {
            if (newState.isConnected && !prevState.isConnected) {
                this.balanceUpdateInterval = setInterval(() => {
                    this.updateBalance();
                }, 30000);
            } else if (!newState.isConnected && prevState.isConnected) {
                if (this.balanceUpdateInterval) {
                    clearInterval(this.balanceUpdateInterval);
                    this.balanceUpdateInterval = null;
                }
            }
        });
    }

    /**
     * Check for existing connections on page load
     */
    async checkExistingConnections() {
        // Check MetaMask
        if (this.metaMaskWallet.isMetaMaskInstalled()) {
            try {
                const accounts = await window.ethereum.request({ method: 'eth_accounts' });
                if (accounts.length > 0) {
                    await this.handleConnectWallet({ detail: { type: 'metamask' } });
                }
            } catch (error) {
                console.log('No existing MetaMask connection');
            }
        }

        // Check Phantom
        if (this.phantomWallet.isPhantomInstalled()) {
            try {
                if (window.solana.isConnected) {
                    await this.handleConnectWallet({ detail: { type: 'phantom' } });
                }
            } catch (error) {
                console.log('No existing Phantom connection');
            }
        }
    }

    /**
     * Handle page visibility changes
     */
    handleVisibilityChange() {
        if (!document.hidden && this.currentWallet) {
            // Update balance when page becomes visible
            this.updateBalance();
        }
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new OrbixWallet();
});

// Export for potential external use
window.OrbixWallet = OrbixWallet;
/**
 * Wallet State Management
 * Manages the application state for wallet connections and user data
 */

export class WalletState {
    constructor() {
        this.state = {
            currentWallet: null,
            walletType: null, // 'metamask' or 'phantom'
            address: null,
            balance: 0,
            currency: 'ETH',
            isConnected: false,
            isLoading: false,
            network: null,
            transactions: [],
            error: null
        };

        this.listeners = [];
    }

    /**
     * Subscribe to state changes
     */
    subscribe(listener) {
        this.listeners.push(listener);
        return () => {
            const index = this.listeners.indexOf(listener);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    /**
     * Update state and notify listeners
     */
    setState(updates) {
        const prevState = { ...this.state };
        this.state = { ...this.state, ...updates };
        
        this.listeners.forEach(listener => {
            listener(this.state, prevState);
        });
    }

    /**
     * Get current state
     */
    getState() {
        return { ...this.state };
    }

    /**
     * Set wallet connection
     */
    setWalletConnection(walletType, wallet, address) {
        this.setState({
            currentWallet: wallet,
            walletType,
            address,
            isConnected: true,
            error: null,
            currency: walletType === 'metamask' ? 'ETH' : 'SOL'
        });
    }

    /**
     * Set loading state
     */
    setLoading(isLoading, message = '') {
        this.setState({
            isLoading,
            loadingMessage: message
        });
    }

    /**
     * Set balance
     */
    setBalance(balance) {
        this.setState({ balance });
    }

    /**
     * Set error
     */
    setError(error) {
        this.setState({ error });
    }

    /**
     * Clear error
     */
    clearError() {
        this.setState({ error: null });
    }

    /**
     * Add transaction to history
     */
    addTransaction(transaction) {
        const transactions = [transaction, ...this.state.transactions];
        this.setState({ transactions });
    }

    /**
     * Update transaction status
     */
    updateTransaction(signature, updates) {
        const transactions = this.state.transactions.map(tx => 
            tx.signature === signature ? { ...tx, ...updates } : tx
        );
        this.setState({ transactions });
    }

    /**
     * Set network
     */
    setNetwork(network) {
        this.setState({ network });
    }

    /**
     * Reset state (disconnect)
     */
    reset() {
        this.setState({
            currentWallet: null,
            walletType: null,
            address: null,
            balance: 0,
            currency: 'ETH',
            isConnected: false,
            isLoading: false,
            network: null,
            transactions: [],
            error: null
        });
    }

    /**
     * Format address for display
     */
    getFormattedAddress() {
        const { address, walletType } = this.state;
        if (!address) return '';
        
        if (walletType === 'metamask') {
            return `${address.slice(0, 6)}...${address.slice(-4)}`;
        } else {
            return `${address.slice(0, 8)}...${address.slice(-8)}`;
        }
    }

    /**
     * Get wallet display name
     */
    getWalletDisplayName() {
        const { walletType } = this.state;
        return walletType === 'metamask' ? 'MetaMask' : 'Phantom';
    }

    /**
     * Get wallet icon URL
     */
    getWalletIcon() {
        const { walletType } = this.state;
        if (walletType === 'metamask') {
            return 'https://upload.wikimedia.org/wikipedia/commons/3/36/MetaMask_Fox.svg';
        } else {
            return 'https://phantom.app/img/meta/phantom-icon.svg';
        }
    }
}
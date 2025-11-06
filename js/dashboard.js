/**
 * Dashboard Controller
 * Handles the multi-tab dashboard interface (Tokens, DeFi, NFTs, Activity)
 */

export class DashboardController {
    constructor(walletInstance, uiController) {
        this.wallet = walletInstance;
        this.ui = uiController;
        this.currentTab = 'tokens';
        this.refreshInterval = null;
        
        this.init();
    }

    /**
     * Initialize dashboard
     */
    init() {
        this.createDashboardTabs();
        this.setupEventListeners();
        this.startAutoRefresh();
    }

    /**
     * Create dashboard tabs HTML
     */
    createDashboardTabs() {
        const dashboardContainer = document.getElementById('dashboard');
        if (!dashboardContainer) return;

        // Find the wallet-info div or dashboard-header
        const walletInfo = dashboardContainer.querySelector('.wallet-info');
        const insertPoint = walletInfo ? walletInfo.closest('.dashboard-header') : null;

        // Find or create tabs container
        let tabsContainer = document.getElementById('dashboardTabs');
        if (!tabsContainer) {
            tabsContainer = document.createElement('div');
            tabsContainer.id = 'dashboardTabs';
            tabsContainer.className = 'dashboard-tabs';
            
            // Insert after wallet info section
            if (insertPoint) {
                insertPoint.parentNode.insertBefore(tabsContainer, insertPoint.nextSibling);
            } else {
                dashboardContainer.prepend(tabsContainer);
            }
        }

        tabsContainer.innerHTML = `
            <div class="tab-navigation">
                <button class="tab-btn active" data-tab="tokens">
                    <i class="fas fa-coins"></i>
                    <span>Tokens</span>
                </button>
                <button class="tab-btn" data-tab="defi">
                    <i class="fas fa-chart-line"></i>
                    <span>DeFi</span>
                </button>
                <button class="tab-btn" data-tab="nfts">
                    <i class="fas fa-image"></i>
                    <span>NFTs</span>
                </button>
                <button class="tab-btn" data-tab="activity">
                    <i class="fas fa-history"></i>
                    <span>Activity</span>
                </button>
            </div>
            
            <div class="tab-content">
                <div id="tokensTab" class="tab-pane active">
                    <div class="network-selector">
                        <select id="networkSelect" class="network-dropdown">
                            <option value="solana">Solana Network</option>
                            <option value="ethereum">Ethereum Network</option>
                        </select>
                    </div>
                    <div id="tokensList" class="tokens-list">
                        <div class="loading-spinner">
                            <i class="fas fa-spinner fa-spin"></i>
                            <span>Cargando tokens...</span>
                        </div>
                    </div>
                </div>
                
                <div id="defiTab" class="tab-pane">
                    <div class="defi-summary">
                        <h3>Posiciones DeFi</h3>
                        <div id="defiPositions" class="defi-positions">
                            <div class="loading-spinner">
                                <i class="fas fa-spinner fa-spin"></i>
                                <span>Cargando posiciones...</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div id="nftsTab" class="tab-pane">
                    <div class="nfts-gallery">
                        <h3>Mi Colección NFT</h3>
                        <div id="nftsList" class="nfts-grid">
                            <div class="loading-spinner">
                                <i class="fas fa-spinner fa-spin"></i>
                                <span>Cargando NFTs...</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div id="activityTab" class="tab-pane">
                    <div class="activity-feed">
                        <h3>Actividad Reciente</h3>
                        <div id="activityList" class="activity-list">
                            <div class="loading-spinner">
                                <i class="fas fa-spinner fa-spin"></i>
                                <span>Cargando actividad...</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.addTabStyles();
    }

    /**
     * Add CSS styles for tabs
     */
    addTabStyles() {
        if (document.getElementById('dashboardStyles')) return;

        const styles = document.createElement('style');
        styles.id = 'dashboardStyles';
        styles.textContent = `
            .dashboard-tabs {
                margin: 20px 0;
            }

            .tab-navigation {
                display: flex;
                background: #f8f9fa;
                border-radius: 12px;
                padding: 4px;
                margin-bottom: 20px;
            }

            .tab-btn {
                flex: 1;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 4px;
                padding: 12px 8px;
                border: none;
                background: transparent;
                border-radius: 8px;
                color: #6b7280;
                cursor: pointer;
                transition: all 0.2s;
                font-size: 12px;
            }

            .tab-btn i {
                font-size: 16px;
            }

            .tab-btn.active {
                background: white;
                color: #4c1d95;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
            }

            .tab-btn:hover:not(.active) {
                color: #374151;
            }

            .tab-content {
                min-height: 300px;
            }

            .tab-pane {
                display: none;
            }

            .tab-pane.active {
                display: block;
            }

            .network-selector {
                margin-bottom: 20px;
            }

            .network-dropdown {
                width: 100%;
                padding: 12px;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                background: white;
                font-size: 14px;
            }

            .tokens-list {
                space-y: 8px;
            }

            .token-item {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 16px;
                background: white;
                border: 1px solid #e5e7eb;
                border-radius: 12px;
                margin-bottom: 8px;
            }

            .token-info {
                display: flex;
                align-items: center;
                gap: 12px;
            }

            .token-logo {
                width: 40px;
                height: 40px;
                border-radius: 50%;
                background: #f3f4f6;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: bold;
                color: #4c1d95;
            }

            .token-details h4 {
                margin: 0;
                font-size: 16px;
                color: #111827;
            }

            .token-details p {
                margin: 0;
                font-size: 14px;
                color: #6b7280;
            }

            .token-balance {
                text-align: right;
            }

            .token-amount {
                font-size: 16px;
                font-weight: 600;
                color: #111827;
            }

            .token-value {
                font-size: 14px;
                color: #6b7280;
            }

            .token-change {
                font-size: 12px;
                font-weight: 500;
            }

            .token-change.positive {
                color: #10b981;
            }

            .token-change.negative {
                color: #ef4444;
            }

            .defi-positions {
                space-y: 12px;
            }

            .defi-position {
                padding: 16px;
                background: white;
                border: 1px solid #e5e7eb;
                border-radius: 12px;
                margin-bottom: 12px;
            }

            .position-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 8px;
            }

            .protocol-name {
                font-weight: 600;
                color: #111827;
            }

            .position-type {
                font-size: 14px;
                color: #6b7280;
            }

            .position-value {
                font-weight: 600;
                color: #10b981;
            }

            .position-apy {
                font-size: 14px;
                color: #4c1d95;
            }

            .nfts-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
                gap: 16px;
            }

            .nft-item {
                background: white;
                border: 1px solid #e5e7eb;
                border-radius: 12px;
                overflow: hidden;
                transition: transform 0.2s;
            }

            .nft-item:hover {
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            }

            .nft-image {
                width: 100%;
                height: 150px;
                object-fit: cover;
            }

            .nft-info {
                padding: 12px;
            }

            .nft-name {
                font-size: 14px;
                font-weight: 600;
                color: #111827;
                margin: 0 0 4px 0;
            }

            .nft-collection {
                font-size: 12px;
                color: #6b7280;
                margin: 0 0 8px 0;
            }

            .nft-price {
                font-size: 12px;
                color: #4c1d95;
                font-weight: 500;
            }

            .activity-list {
                space-y: 8px;
            }

            .activity-item {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 16px;
                background: white;
                border: 1px solid #e5e7eb;
                border-radius: 12px;
                margin-bottom: 8px;
            }

            .activity-icon {
                width: 40px;
                height: 40px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 16px;
            }

            .activity-icon.send {
                background: #fef3c7;
                color: #d97706;
            }

            .activity-icon.receive {
                background: #d1fae5;
                color: #059669;
            }

            .activity-details {
                flex: 1;
            }

            .activity-type {
                font-weight: 600;
                color: #111827;
                margin: 0 0 4px 0;
            }

            .activity-address {
                font-size: 14px;
                color: #6b7280;
                font-family: monospace;
            }

            .activity-time {
                font-size: 12px;
                color: #9ca3af;
            }

            .activity-amount {
                text-align: right;
            }

            .loading-spinner {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 40px;
                color: #6b7280;
            }

            .loading-spinner i {
                font-size: 24px;
                margin-bottom: 8px;
            }

            @media (max-width: 768px) {
                .tab-btn {
                    font-size: 11px;
                    padding: 8px 4px;
                }

                .tab-btn span {
                    display: none;
                }

                .nfts-grid {
                    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
                }
            }
        `;

        document.head.appendChild(styles);
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Tab switching
        document.addEventListener('click', (e) => {
            if (e.target.closest('.tab-btn')) {
                const tabBtn = e.target.closest('.tab-btn');
                const tabName = tabBtn.dataset.tab;
                this.switchTab(tabName);
            }
        });

        // Network switching
        document.addEventListener('change', (e) => {
            if (e.target.id === 'networkSelect') {
                this.handleNetworkChange(e.target.value);
            }
        });

        // Listen for wallet network changes
        window.addEventListener('walletNetworkChanged', (e) => {
            this.refreshCurrentTab();
        });
    }

    /**
     * Switch active tab
     */
    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab panes
        document.querySelectorAll('.tab-pane').forEach(pane => {
            pane.classList.remove('active');
        });
        document.getElementById(`${tabName}Tab`).classList.add('active');

        this.currentTab = tabName;
        this.loadTabContent(tabName);
    }

    /**
     * Load content for specific tab
     */
    async loadTabContent(tabName) {
        try {
            switch (tabName) {
                case 'tokens':
                    await this.loadTokens();
                    break;
                case 'defi':
                    await this.loadDeFi();
                    break;
                case 'nfts':
                    await this.loadNFTs();
                    break;
                case 'activity':
                    await this.loadActivity();
                    break;
            }
        } catch (error) {
            console.error(`Error loading ${tabName} content:`, error);
            this.showTabError(tabName, error.message);
        }
    }

    /**
     * Load tokens tab
     */
    async loadTokens() {
        const container = document.getElementById('tokensList');
        if (!container) return;

        try {
            const portfolio = await this.wallet.getPortfolioSummary();
            
            container.innerHTML = `
                <div class="portfolio-summary">
                    <div class="total-value">
                        <h3>Valor Total del Portfolio</h3>
                        <div class="total-amount">$${portfolio.totalValue.toFixed(2)}</div>
                    </div>
                </div>
                <div class="tokens-grid">
                    ${portfolio.tokens.map(token => `
                        <div class="token-item">
                            <div class="token-info">
                                <div class="token-logo">
                                    ${token.logoURI ? 
                                        `<img src="${token.logoURI}" alt="${token.symbol}" width="40" height="40" onerror="this.style.display='none'">` :
                                        token.symbol.charAt(0)
                                    }
                                </div>
                                <div class="token-details">
                                    <h4>${token.name}</h4>
                                    <p>${token.symbol}</p>
                                </div>
                            </div>
                            <div class="token-balance">
                                <div class="token-amount">${token.balance.toFixed(4)} ${token.symbol}</div>
                                <div class="token-value">$${token.value.toFixed(2)}</div>
                                <div class="token-change ${token.change24h >= 0 ? 'positive' : 'negative'}">
                                    ${token.change24h >= 0 ? '+' : ''}${token.change24h.toFixed(2)}%
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        } catch (error) {
            container.innerHTML = `<div class="error-message">Error cargando tokens: ${error.message}</div>`;
        }
    }

    /**
     * Load DeFi tab
     */
    async loadDeFi() {
        const container = document.getElementById('defiPositions');
        if (!container) return;

        try {
            const positions = await this.wallet.getDeFiPositions();
            
            if (positions.length === 0) {
                container.innerHTML = '<div class="empty-state">No tienes posiciones DeFi activas</div>';
                return;
            }

            container.innerHTML = positions.map(position => `
                <div class="defi-position">
                    <div class="position-header">
                        <div>
                            <div class="protocol-name">${position.protocol}</div>
                            <div class="position-type">${position.type}</div>
                        </div>
                        <div>
                            <div class="position-value">$${position.value.toFixed(2)}</div>
                            <div class="position-apy">APY: ${position.apy}%</div>
                        </div>
                    </div>
                    <div class="position-tokens">
                        Tokens: ${position.tokens.join(' / ')}
                    </div>
                </div>
            `).join('');
        } catch (error) {
            container.innerHTML = `<div class="error-message">Error cargando posiciones DeFi: ${error.message}</div>`;
        }
    }

    /**
     * Load NFTs tab
     */
    async loadNFTs() {
        const container = document.getElementById('nftsList');
        if (!container) return;

        try {
            const nfts = await this.wallet.getNFTs();
            
            if (nfts.length === 0) {
                container.innerHTML = '<div class="empty-state">No tienes NFTs en esta red</div>';
                return;
            }

            container.innerHTML = nfts.map(nft => `
                <div class="nft-item">
                    <img src="${nft.image}" alt="${nft.name}" class="nft-image">
                    <div class="nft-info">
                        <h4 class="nft-name">${nft.name}</h4>
                        <p class="nft-collection">${nft.collection}</p>
                        <div class="nft-price">Floor: ${nft.floorPrice} ${this.wallet.getCurrentNetwork().currency}</div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            container.innerHTML = `<div class="error-message">Error cargando NFTs: ${error.message}</div>`;
        }
    }

    /**
     * Load Activity tab
     */
    async loadActivity() {
        const container = document.getElementById('activityList');
        if (!container) return;

        try {
            const activities = await this.wallet.getRecentActivity();
            
            if (activities.length === 0) {
                container.innerHTML = '<div class="empty-state">No hay actividad reciente</div>';
                return;
            }

            container.innerHTML = activities.map(activity => `
                <div class="activity-item">
                    <div class="activity-icon ${activity.type}">
                        <i class="fas fa-${activity.type === 'send' ? 'arrow-up' : 'arrow-down'}"></i>
                    </div>
                    <div class="activity-details">
                        <div class="activity-type">
                            ${activity.type === 'send' ? 'Enviado' : 'Recibido'}
                        </div>
                        <div class="activity-address">${this.formatAddress(activity.address)}</div>
                        <div class="activity-time">${this.formatTime(activity.timestamp)}</div>
                    </div>
                    <div class="activity-amount">
                        <div class="amount ${activity.type === 'send' ? 'negative' : 'positive'}">
                            ${activity.type === 'send' ? '-' : '+'}${activity.amount} ${activity.currency}
                        </div>
                        <div class="status ${activity.status}">${this.getStatusText(activity.status)}</div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            container.innerHTML = `<div class="error-message">Error cargando actividad: ${error.message}</div>`;
        }
    }

    /**
     * Handle network change
     */
    async handleNetworkChange(network) {
        try {
            await this.wallet.switchNetwork(network);
            this.refreshCurrentTab();
        } catch (error) {
            console.error('Error switching network:', error);
            this.ui.showToast(error.message, 'error');
        }
    }

    /**
     * Refresh current tab content
     */
    refreshCurrentTab() {
        this.loadTabContent(this.currentTab);
    }

    /**
     * Start auto refresh
     */
    startAutoRefresh() {
        this.refreshInterval = setInterval(() => {
            this.refreshCurrentTab();
        }, 30000); // Refresh every 30 seconds
    }

    /**
     * Stop auto refresh
     */
    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    /**
     * Show tab error
     */
    showTabError(tabName, error) {
        const container = document.getElementById(`${tabName}Tab`).querySelector('.loading-spinner').parentElement;
        if (container) {
            container.innerHTML = `<div class="error-message">Error: ${error}</div>`;
        }
    }

    /**
     * Format address for display
     */
    formatAddress(address) {
        if (!address) return '';
        return `${address.slice(0, 8)}...${address.slice(-8)}`;
    }

    /**
     * Format timestamp
     */
    formatTime(timestamp) {
        const now = Date.now();
        const diff = now - timestamp;
        
        if (diff < 60000) return 'Hace un momento';
        if (diff < 3600000) return `Hace ${Math.floor(diff / 60000)} min`;
        if (diff < 86400000) return `Hace ${Math.floor(diff / 3600000)} h`;
        
        return new Date(timestamp).toLocaleDateString();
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
     * Destroy dashboard
     */
    destroy() {
        this.stopAutoRefresh();
    }
}
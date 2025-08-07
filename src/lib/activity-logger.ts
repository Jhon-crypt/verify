import { useApiClient } from '@/hooks/useApiClient';

interface ActivityLogData {
  action: string;
  resource_type?: string;
  resource_id?: string;
  resource_name?: string;
  event_type: string;
  event_category: string;
  severity?: string;
  title: string;
  description: string;
  page?: string;
  element?: string;
  context?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

class ActivityLogger {
  private api: ReturnType<typeof useApiClient>;
  private userEmail: string;

  constructor(api: ReturnType<typeof useApiClient>, userEmail: string) {
    this.api = api;
    this.userEmail = userEmail;
  }

  private async logActivity(data: ActivityLogData) {
    try {
      await this.api.post('/api/logs/activity', {
        action: data.action,
        user_email: this.userEmail,
        customer_id: data.resource_type === 'customer' ? data.resource_id : undefined,
        session_id: data.resource_type === 'verification_session' ? data.resource_id : undefined,
        message: data.title,
        details: data.description,
        page: data.page,
        element: data.element,
        metadata: {
          resource_type: data.resource_type,
          resource_id: data.resource_id,
          resource_name: data.resource_name,
          event_type: data.event_type,
          event_category: data.event_category,
          severity: data.severity || 'info',
          ...data.context,
          ...data.metadata
        }
      });
    } catch (error) {
      console.error('Failed to log activity:', error);
      // Don't throw - logging failures shouldn't break the application
    }
  }

  // Navigation & Page Actions
  async logPageView(page: string, metadata?: Record<string, unknown>) {
    await this.logActivity({
      action: 'page_viewed',
      event_type: 'page_access',
      event_category: 'navigation',
      title: `Accessed ${page} page`,
      description: `User navigated to and viewed the ${page} page`,
      page,
      metadata
    });
  }

  // Customer Management Actions
  async logCustomerView(customerId: string, customerName: string) {
    await this.logActivity({
      action: 'customer_viewed',
      resource_type: 'customer',
      resource_id: customerId,
      resource_name: customerName,
      event_type: 'customer_access',
      event_category: 'customer_management',
      title: `Viewed customer ${customerName}`,
      description: `User accessed detailed view of customer profile for ${customerName}`,
      page: 'customers',
      element: 'customer-detail-view'
    });
  }

  async logCustomerSearch(searchTerm: string, resultsCount: number) {
    await this.logActivity({
      action: 'customers_searched',
      event_type: 'search_query',
      event_category: 'customer_management',
      title: `Searched customers for "${searchTerm}"`,
      description: `User performed customer search with term "${searchTerm}" returning ${resultsCount} results`,
      page: 'customers',
      element: 'search-input',
      metadata: { searchTerm, resultsCount }
    });
  }

  async logCustomerFilter(filterType: string, filterValue: string) {
    await this.logActivity({
      action: 'customers_filtered',
      event_type: 'filter_applied',
      event_category: 'customer_management',
      title: `Filtered customers by ${filterType}`,
      description: `User applied filter to customer list - ${filterType} set to ${filterValue}`,
      page: 'customers',
      element: 'filter-controls',
      metadata: { filterType, filterValue }
    });
  }

  async logCustomerExport(format: string, count: number) {
    await this.logActivity({
      action: 'customers_exported',
      event_type: 'data_export',
      event_category: 'customer_management',
      title: `Exported ${count} customers`,
      description: `User exported customer data in ${format} format containing ${count} records`,
      page: 'customers',
      element: 'export-button',
      metadata: { format, count }
    });
  }

  // Session Management Actions
  async logSessionView(sessionId: string, customerName?: string) {
    await this.logActivity({
      action: 'session_viewed',
      resource_type: 'verification_session',
      resource_id: sessionId,
      resource_name: customerName ? `Session for ${customerName}` : `Session ${sessionId}`,
      event_type: 'session_access',
      event_category: 'verification',
      title: `Viewed verification session`,
      description: `User accessed detailed view of verification session${customerName ? ` belonging to customer ${customerName}` : ''}`,
      page: 'sessions',
      element: 'session-detail-view',
      metadata: { sessionId, customerName }
    });
  }

  async logSessionSearch(searchTerm: string, resultsCount: number) {
    await this.logActivity({
      action: 'sessions_searched',
      event_type: 'search_query',
      event_category: 'verification',
      title: `Searched sessions for "${searchTerm}"`,
      description: `User performed session search with term "${searchTerm}" returning ${resultsCount} results`,
      page: 'sessions',
      element: 'search-input',
      metadata: { searchTerm, resultsCount }
    });
  }

  async logSessionFilter(filterType: string, filterValue: string) {
    await this.logActivity({
      action: 'sessions_filtered',
      event_type: 'filter_applied',
      event_category: 'verification',
      title: `Filtered sessions by ${filterType}`,
      description: `User applied filter to session list - ${filterType} set to ${filterValue}`,
      page: 'sessions',
      element: 'filter-controls',
      metadata: { filterType, filterValue }
    });
  }

  async logSessionStatusUpdate(sessionId: string, oldStatus: string, newStatus: string) {
    await this.logActivity({
      action: 'session_status_updated',
      resource_type: 'verification_session',
      resource_id: sessionId,
      event_type: 'status_change',
      event_category: 'verification',
      title: `Updated session status`,
      description: `User manually changed verification session status from ${oldStatus} to ${newStatus}`,
      page: 'sessions',
      element: 'status-update-button',
      metadata: { sessionId, oldStatus, newStatus }
    });
  }

  // Configuration Management Actions
  async logConfigurationCreate(configName: string) {
    await this.logActivity({
      action: 'configuration_created',
      resource_type: 'verification_configuration',
      resource_name: configName,
      event_type: 'configuration_created',
      event_category: 'configuration',
      title: `Created verification configuration`,
      description: `User successfully created a new verification configuration named "${configName}"`,
      page: 'configurations',
      element: 'create-configuration-form',
      metadata: { configName }
    });
  }

  async logConfigurationEdit(configId: string, configName: string) {
    await this.logActivity({
      action: 'configuration_edited',
      resource_type: 'verification_configuration',
      resource_id: configId,
      resource_name: configName,
      event_type: 'configuration_modified',
      event_category: 'configuration',
      title: `Edited verification configuration`,
      description: `User modified settings for verification configuration "${configName}"`,
      page: 'configurations',
      element: 'edit-configuration-form',
      metadata: { configId, configName }
    });
  }

  async logConfigurationPublish(configId: string, configName: string) {
    await this.logActivity({
      action: 'configuration_published',
      resource_type: 'verification_configuration',
      resource_id: configId,
      resource_name: configName,
      event_type: 'configuration_published',
      event_category: 'configuration',
      title: `Published verification configuration`,
      description: `User made verification configuration "${configName}" live and available for public use`,
      page: 'configurations',
      element: 'publish-button',
      metadata: { configId, configName }
    });
  }

  async logConfigurationUnpublish(configId: string, configName: string) {
    await this.logActivity({
      action: 'configuration_unpublished',
      resource_type: 'verification_configuration',
      resource_id: configId,
      resource_name: configName,
      event_type: 'configuration_unpublished',
      event_category: 'configuration',
      title: `Unpublished verification configuration`,
      description: `User deactivated verification configuration "${configName}" making it unavailable for public use`,
      page: 'configurations',
      element: 'unpublish-button',
      metadata: { configId, configName }
    });
  }

  async logConfigurationDelete(configId: string, configName: string) {
    await this.logActivity({
      action: 'configuration_deleted',
      resource_type: 'verification_configuration',
      resource_id: configId,
      resource_name: configName,
      event_type: 'configuration_deleted',
      event_category: 'configuration',
      severity: 'warning',
      title: `Deleted verification configuration`,
      description: `User permanently removed verification configuration "${configName}" from the system`,
      page: 'configurations',
      element: 'delete-button',
      metadata: { configId, configName }
    });
  }

  async logConfigurationClone(originalConfigName: string, newConfigName: string) {
    await this.logActivity({
      action: 'configuration_cloned',
      resource_type: 'verification_configuration',
      resource_name: newConfigName,
      event_type: 'configuration_cloned',
      event_category: 'configuration',
      title: `Cloned verification configuration`,
      description: `User created a copy of verification configuration "${originalConfigName}" with name "${newConfigName}"`,
      page: 'configurations',
      element: 'clone-button',
      metadata: { originalConfigName, newConfigName }
    });
  }

  // API Key Management Actions
  async logApiKeyCreate(keyName: string, permissions: string[]) {
    await this.logActivity({
      action: 'api_key_created',
      resource_type: 'api_key',
      resource_name: keyName,
      event_type: 'api_key_created',
      event_category: 'api_management',
      title: `Created API key`,
      description: `User generated a new API key named "${keyName}" with permissions: ${permissions.join(', ')}`,
      page: 'api-keys',
      element: 'create-api-key-form',
      metadata: { keyName, permissions }
    });
  }

  async logApiKeyView(keyId: string, keyName: string) {
    await this.logActivity({
      action: 'api_key_viewed',
      resource_type: 'api_key',
      resource_id: keyId,
      resource_name: keyName,
      event_type: 'api_key_access',
      event_category: 'api_management',
      title: `Viewed API key`,
      description: `User accessed details for API key "${keyName}"`,
      page: 'api-keys',
      element: 'api-key-details',
      metadata: { keyId, keyName }
    });
  }

  async logApiKeyDelete(keyId: string, keyName: string) {
    await this.logActivity({
      action: 'api_key_deleted',
      resource_type: 'api_key',
      resource_id: keyId,
      resource_name: keyName,
      event_type: 'api_key_deleted',
      event_category: 'api_management',
      severity: 'warning',
      title: `Deleted API key`,
      description: `User permanently removed API key "${keyName}" from the system`,
      page: 'api-keys',
      element: 'delete-button',
      metadata: { keyId, keyName }
    });
  }

  async logApiKeyCopy(keyName: string) {
    await this.logActivity({
      action: 'api_key_copied',
      resource_type: 'api_key',
      resource_name: keyName,
      event_type: 'api_key_copied',
      event_category: 'api_management',
      title: `Copied API key`,
      description: `User copied API key value for "${keyName}" to clipboard`,
      page: 'api-keys',
      element: 'copy-button',
      metadata: { keyName }
    });
  }

  // Billing Actions
  async logBillingView() {
    await this.logActivity({
      action: 'billing_viewed',
      event_type: 'page_access',
      event_category: 'billing',
      title: `Accessed billing information`,
      description: `User viewed billing dashboard and usage statistics`,
      page: 'billing',
      element: 'billing-dashboard'
    });
  }

  async logInvoiceDownload(invoiceId: string, month: string) {
    await this.logActivity({
      action: 'invoice_downloaded',
      resource_type: 'invoice',
      resource_id: invoiceId,
      resource_name: `Invoice ${month}`,
      event_type: 'file_download',
      event_category: 'billing',
      title: `Downloaded invoice`,
      description: `User downloaded invoice ${invoiceId} for billing period ${month}`,
      page: 'billing',
      element: 'download-invoice-button',
      metadata: { invoiceId, month }
    });
  }

  async logPaymentMethodUpdate(method: string) {
    await this.logActivity({
      action: 'payment_method_updated',
      event_type: 'payment_method_change',
      event_category: 'billing',
      title: `Updated payment method`,
      description: `User changed billing payment method to ${method}`,
      page: 'billing',
      element: 'payment-method-form',
      metadata: { method }
    });
  }

  // Logs Page Actions
  async logLogsView(logType: string, filters?: Record<string, string>) {
    await this.logActivity({
      action: 'logs_viewed',
      event_type: 'page_access',
      event_category: 'audit',
      title: `Accessed logs`,
      description: `User viewed logs page filtered by type: ${logType}${filters ? ` with additional filters: ${JSON.stringify(filters)}` : ''}`,
      page: 'logs',
      element: 'logs-table',
      metadata: { logType, filters }
    });
  }

  async logLogsSearch(searchTerm: string, resultsCount: number) {
    await this.logActivity({
      action: 'logs_searched',
      event_type: 'search_query',
      event_category: 'audit',
      title: `Searched logs`,
      description: `User performed log search with term "${searchTerm}" returning ${resultsCount} results`,
      page: 'logs',
      element: 'search-input',
      metadata: { searchTerm, resultsCount }
    });
  }

  async logLogsExport(format: string, dateRange: string, count: number) {
    await this.logActivity({
      action: 'logs_exported',
      event_type: 'data_export',
      event_category: 'audit',
      title: `Exported logs`,
      description: `User exported log data for ${dateRange} in ${format} format containing ${count} records`,
      page: 'logs',
      element: 'export-button',
      metadata: { format, dateRange, count }
    });
  }

  // General Actions
  async logSearch(page: string, searchTerm: string, resultsCount: number) {
    await this.logActivity({
      action: 'search_performed',
      event_type: 'search_query',
      event_category: 'general',
      title: `Performed search on ${page}`,
      description: `User performed search on ${page} page with term "${searchTerm}" returning ${resultsCount} results`,
      page,
      element: 'search-input',
      metadata: { searchTerm, resultsCount }
    });
  }

  async logButtonClick(page: string, buttonName: string, context?: Record<string, unknown>) {
    await this.logActivity({
      action: 'button_clicked',
      event_type: 'user_interaction',
      event_category: 'general',
      title: `Clicked ${buttonName}`,
      description: `User clicked the "${buttonName}" button on ${page} page`,
      page,
      element: buttonName.toLowerCase().replace(/\s+/g, '-'),
      metadata: context
    });
  }

  async logFormSubmission(page: string, formName: string, success: boolean, data?: Record<string, unknown>) {
    await this.logActivity({
      action: 'form_submitted',
      event_type: 'form_submission',
      event_category: 'general',
      severity: success ? 'info' : 'warning',
      title: `${success ? 'Successfully submitted' : 'Failed to submit'} ${formName} form`,
      description: `User attempted to submit ${formName} form on ${page} page - ${success ? 'Success' : 'Failed'}`,
      page,
      element: formName.toLowerCase().replace(/\s+/g, '-') + '-form',
      metadata: { success, formData: data }
    });
  }

  async logDataExport(page: string, exportType: string, format: string, recordCount: number) {
    await this.logActivity({
      action: 'data_exported',
      event_type: 'data_export',
      event_category: 'general',
      title: `Exported ${exportType} data`,
      description: `User exported ${exportType} data from ${page} page in ${format} format containing ${recordCount} records`,
      page,
      element: 'export-button',
      metadata: { exportType, format, recordCount }
    });
  }
}

export default ActivityLogger; 
/**
 * Universal Server-Sent Events (SSE) client for Browser, Node.js 18+, Bun, and Deno
 */
export class UniversalSSEClient {
    static MAX_BUFFER_SIZE = 1024 * 1024; // 1 MiB
    url;
    customFetch;
    abortController = null;
    isExplicitlyClosed = false;
    reconnectTimeout = null;
    retryDelay = 2000;
    maxRetryDelay = 30000;
    currentRetryDelay = 2000;
    onMessage = null;
    onStatusChange = null;
    constructor(url, customFetch) {
        this.url = url;
        this.customFetch = customFetch;
    }
    setUrl(newUrl) {
        const changed = this.url !== newUrl;
        this.url = newUrl;
        if (changed && this.isConnected()) {
            // Reconnect with new URL (e.g. token changed)
            this.reconnect();
        }
    }
    isConnected() {
        return this.abortController !== null && !this.isExplicitlyClosed;
    }
    connect() {
        if (this.isConnected())
            return;
        if (this.reconnectTimeout) {
            clearTimeout(this.reconnectTimeout);
            this.reconnectTimeout = null;
        }
        this.isExplicitlyClosed = false;
        this.startStream();
    }
    disconnect() {
        this.isExplicitlyClosed = true;
        if (this.reconnectTimeout) {
            clearTimeout(this.reconnectTimeout);
            this.reconnectTimeout = null;
        }
        if (this.abortController) {
            this.abortController.abort();
            this.abortController = null;
        }
        this.notifyStatus('disconnected');
    }
    reconnect() {
        this.disconnect();
        this.connect();
    }
    notifyStatus(status, error) {
        if (this.onStatusChange) {
            try {
                this.onStatusChange(status, error);
            }
            catch (e) {
                console.error('Error in SSE status callback:', e);
            }
        }
    }
    async startStream() {
        if (this.isExplicitlyClosed)
            return;
        if (this.reconnectTimeout) {
            clearTimeout(this.reconnectTimeout);
            this.reconnectTimeout = null;
        }
        if (this.abortController) {
            this.abortController.abort();
            this.abortController = null;
        }
        this.abortController = new AbortController();
        const signal = this.abortController.signal;
        try {
            const fetchFn = this.customFetch || fetch;
            const response = await fetchFn(this.url, {
                method: 'GET',
                headers: {
                    'Accept': 'text/event-stream',
                    'Cache-Control': 'no-cache',
                },
                signal,
            });
            if (!response.ok) {
                throw new Error(`SSE HTTP error ${response.status}: ${response.statusText}`);
            }
            if (!response.body) {
                throw new Error('SSE response body is not readable');
            }
            // Reset backoff delay on successful connection
            this.currentRetryDelay = this.retryDelay;
            this.notifyStatus('connected');
            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let buffer = '';
            let currentEvent = 'message';
            let currentData = '';
            let currentId = '';
            try {
                while (!signal.aborted) {
                    const { value, done } = await reader.read();
                    if (done)
                        break;
                    buffer += decoder.decode(value, { stream: true });
                    if (buffer.length > UniversalSSEClient.MAX_BUFFER_SIZE) {
                        throw new Error('SSE stream buffer exceeded maximum allowed size');
                    }
                    const lines = buffer.split(/\r\n|\r|\n/);
                    // Keep the last partial line in the buffer
                    buffer = lines.pop() || '';
                    for (const line of lines) {
                        if (line.trim() === '') {
                            // Dispatch event when empty line encountered
                            if (currentData) {
                                if (currentData.endsWith('\n')) {
                                    currentData = currentData.slice(0, -1);
                                }
                                if (this.onMessage) {
                                    try {
                                        this.onMessage({
                                            event: currentEvent,
                                            data: currentData,
                                            id: currentId,
                                        });
                                    }
                                    catch (listenerErr) {
                                        console.error('[PadiBase SSE] Listener error:', listenerErr);
                                    }
                                }
                            }
                            currentEvent = 'message';
                            currentData = '';
                            currentId = '';
                            continue;
                        }
                        if (line.startsWith(':')) {
                            // Comment or keep-alive ping, ignore
                            continue;
                        }
                        const colonIdx = line.indexOf(':');
                        let field = line;
                        let val = '';
                        if (colonIdx !== -1) {
                            field = line.substring(0, colonIdx);
                            val = line.substring(colonIdx + 1);
                            if (val.startsWith(' ')) {
                                val = val.substring(1);
                            }
                        }
                        if (field === 'event') {
                            currentEvent = val;
                        }
                        else if (field === 'data') {
                            currentData += (currentData ? '\n' : '') + val;
                        }
                        else if (field === 'id') {
                            currentId = val;
                        }
                    }
                }
            }
            finally {
                await reader.cancel().catch(() => { });
                try {
                    reader.releaseLock();
                }
                catch {
                    // ignore if already released
                }
            }
            // Stream ended cleanly
            if (!this.isExplicitlyClosed) {
                this.scheduleReconnect();
            }
        }
        catch (err) {
            if (signal.aborted || this.isExplicitlyClosed) {
                return;
            }
            this.notifyStatus('error', err);
            this.scheduleReconnect();
        }
    }
    scheduleReconnect() {
        if (this.isExplicitlyClosed)
            return;
        this.notifyStatus('reconnecting');
        if (this.abortController) {
            this.abortController = null;
        }
        if (this.reconnectTimeout) {
            clearTimeout(this.reconnectTimeout);
        }
        this.reconnectTimeout = setTimeout(() => {
            this.reconnectTimeout = null;
            // Exponential backoff
            this.currentRetryDelay = Math.min(this.currentRetryDelay * 1.5, this.maxRetryDelay);
            this.startStream();
        }, this.currentRetryDelay);
    }
}
//# sourceMappingURL=sse.js.map
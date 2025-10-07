// Optional notifications utility
// This can be extended with react-hot-toast or similar libraries

export interface ToastOptions {
  duration?: number
  position?: 'top' | 'bottom'
  type?: 'success' | 'error' | 'info' | 'warning'
}

export class ToastService {
  private static instance: ToastService

  static getInstance(): ToastService {
    if (!ToastService.instance) {
      ToastService.instance = new ToastService()
    }
    return ToastService.instance
  }

  success(message: string, options?: ToastOptions) {
    console.log('✅ Success:', message)
    // Future: Integrate with react-hot-toast
  }

  error(message: string, options?: ToastOptions) {
    console.error('❌ Error:', message)
    // Future: Integrate with react-hot-toast
  }

  info(message: string, options?: ToastOptions) {
    console.info('ℹ️ Info:', message)
    // Future: Integrate with react-hot-toast
  }

  warning(message: string, options?: ToastOptions) {
    console.warn('⚠️ Warning:', message)
    // Future: Integrate with react-hot-toast
  }
}

export const toast = ToastService.getInstance()

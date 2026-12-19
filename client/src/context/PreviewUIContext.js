import { createContext, useContext } from 'react'

export const PreviewUIContext = createContext({
  openNotice: () => {},
  openListingPreview: () => {},
})

export function usePreviewUI() {
  return useContext(PreviewUIContext)
}

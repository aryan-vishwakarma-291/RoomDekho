const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i

export function isValidListingId(id) {
  return typeof id === 'string' && OBJECT_ID_REGEX.test(id.trim())
}

export function getFavoriteActionState({
  isAuthenticated = false,
  isProfileLoading = false,
  role = '',
  listingId = '',
} = {}) {
  if (!isValidListingId(listingId)) {
    return 'sample_only'
  }
  if (!isAuthenticated) {
    return 'login_required'
  }
  if (isProfileLoading || !role) {
    return 'loading'
  }
  if (role !== 'renter') {
    return 'renter_only'
  }
  return 'allowed'
}

export function formatUnavailableReason(reason) {
  if (reason === 'deleted') {
    return {
      title: 'Listing removed by owner',
      description:
        'This property has been permanently deleted. You can safely remove it from your saved list.',
    }
  }
  return {
    title: 'Listing currently unavailable',
    description:
      'This property is temporarily hidden or unavailable for public viewing. You can remove it from your saved list at any time.',
  }
}

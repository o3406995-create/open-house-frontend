import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import SearchBar, { type SearchBarValues } from "@/components/search/searchBar"
import SearchFilterBar, { type FilterValues } from "@/components/search/searchFilterBar"
import MapPlaceholder from "@/components/search/mapPlaceholder"
import { useSearchPropertiesMutation } from "@/store/propertiesApi"
import { geocodeFreeTextAddress } from "@/services/addressService"
import { isValidAddress } from "@/utils/addressValidation"
import { dateRangeToWindow } from "@/utils/searchDateRange"
import { agentsLinkFor } from "@/utils/agentDirectory"
import heroImage from "@/assets/hero.jpg"
import { searchPageConstants as C } from "@/common/constants"

interface MapCenter {
  lat: number
  lng: number
}

export default function SearchPage() {
  const [searchProperties, { data: properties = [] }] = useSearchPropertiesMutation()
  const [searchParams] = useSearchParams()
  const [filters, setFilters] = useState<FilterValues>({})
  const [lastSearch, setLastSearch] = useState<SearchBarValues | null>(null)
  const [mapCenter, setMapCenter] = useState<MapCenter | null>(C.DEFAULT_MAP_CENTER)
  const [mapRadiusMeters, setMapRadiusMeters] = useState(C.DEFAULT_RADIUS_METERS)
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState("")
  const lastSearchAtRef = useRef(0)

  const urlAddress = searchParams.get(C.URL_ADDRESS_PARAM)

  const runSearch = async (barValues: SearchBarValues, appliedFilters: FilterValues) => {
    const now = Date.now()
    if (now - lastSearchAtRef.current < C.SEARCH_DEBOUNCE_MS) {
      return
    }
    lastSearchAtRef.current = now

    setIsSearching(true)
    setSearchError("")
    const startedAt = Date.now()

    try {
      setMapCenter({ lat: barValues.latitude, lng: barValues.longitude })
      setMapRadiusMeters(barValues.radiusMeters)

      await searchProperties({
        latitude: barValues.latitude,
        longitude: barValues.longitude,
        radiusMeters: barValues.radiusMeters,
        ...dateRangeToWindow(barValues.dateRange),
        ...appliedFilters,
      }).unwrap()
    } catch {
      setSearchError("Search failed. Please try again.")
    } finally {
      const elapsed = Date.now() - startedAt
      if (elapsed < C.MIN_LOADING_MS) {
        await new Promise((resolve) => setTimeout(resolve, C.MIN_LOADING_MS - elapsed))
      }
      setIsSearching(false)
    }
  }

  const handleSearch = (values: SearchBarValues) => {
    setLastSearch(values)
    runSearch(values, filters)
  }

  const handleFilterChange = (newFilters: FilterValues) => {
    setFilters(newFilters)
    if (lastSearch) runSearch(lastSearch, newFilters)
  }

  // Latest-handler ref so the URL effect below depends only on the address
  const handleSearchRef = useRef(handleSearch)
  useEffect(() => {
    handleSearchRef.current = handleSearch
  })

  // Search started from the navbar search box: /?address=...
  useEffect(() => {
    if (!urlAddress || !isValidAddress(urlAddress)) return

    let cancelled = false
    geocodeFreeTextAddress(urlAddress).then(({ latitude, longitude }) => {
      if (cancelled) return
      handleSearchRef.current({
        address: urlAddress,
        latitude,
        longitude,
        radiusMeters: C.DEFAULT_RADIUS_METERS,
        dateRange: C.DEFAULT_DATE_RANGE,
      })
    })

    return () => {
      cancelled = true
    }
  }, [urlAddress])

  return (
    <div className="relative flex flex-1 flex-col">
      {/* Hero. On narrow screens it has extra bottom padding that the search card overlaps. */}
      <div
        className="relative shrink-0 bg-cover bg-center px-4 pb-20 pt-6 md:h-[240px] md:px-6 md:pb-0 md:pt-4"
        style={{ backgroundImage: `url(${heroImage})` }}
      >
        <div className="absolute inset-0 bg-slate-900/40" />
        <div className="relative mx-auto w-full max-w-5xl">
          <p className="text-3xl font-bold text-white sm:text-4xl">
            {C.HERO_TITLE_LINE_1}
            <br />
            {C.HERO_TITLE_LINE_2}
          </p>
          <p className="mt-2 max-w-md text-sm text-white/90">{C.HERO_SUBTITLE}</p>
        </div>
      </div>

      {/* Search card: in the flow below the hero on narrow screens, overlaid from md up */}
      <div className="relative z-10 mx-auto -mt-14 w-full max-w-5xl shrink-0 px-4 md:absolute md:left-1/2 md:top-[180px] md:mx-0 md:mt-0 md:-translate-x-1/2 md:px-6">
        <div className="rounded-2xl bg-white p-2 shadow-xl">
          <SearchBar onSearch={handleSearch} isLoading={isSearching} />
          <SearchFilterBar onChange={handleFilterChange} />
        </div>
        {searchError && (
          <p className="mt-2 rounded-lg bg-white px-3 py-2 text-sm text-red-600 shadow">
            {searchError}
          </p>
        )}
      </div>

      {/* The map takes whatever height is left, with a minimum so it never collapses */}
      <div className="relative min-h-[360px] flex-1">
        <div className="absolute inset-0">
          <MapPlaceholder
            properties={properties}
            center={mapCenter ?? undefined}
            radiusMeters={mapRadiusMeters}
            agentsHref={agentsLinkFor(lastSearch?.address ?? "", properties)}
          />
        </div>
      </div>
    </div>
  )
}
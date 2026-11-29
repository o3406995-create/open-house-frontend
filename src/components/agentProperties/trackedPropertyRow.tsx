import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { Bath, BedDouble, CalendarDays, Car, ImageOff, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import ComingSoonButton from "@/components/property/comingSoonButton"
import type { TrackedPropertyDTO } from "@/store/propertiesApi"
import {
  formatOpenHouseDate,
  formatOpenHouseTime,
  getUpcomingOpenHouses,
  isOpenHouseToday,
} from "@/utils/formatOpenHouse"
import {
  agentPropertiesConstants as A,
  propertyDetailsConstants as D,
  savedPropertiesConstants as S,
} from "@/common/constants"

const DETAILS_CLASS =
  "inline-flex min-h-9 items-center justify-center rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-medium text-blue-600 hover:bg-slate-50"

interface TrackedPropertyRowProps {
  item: TrackedPropertyDTO
  nowMs: number
  removing: boolean
  onRemove: (trackedId: number) => void
}

function Stat({ icon, value, label }: { icon: ReactNode; value: number; label: string }) {
  return (
    <span className="flex items-center gap-1">
      {icon}
      <span>{value}</span>
      <span className="sr-only">{label}</span>
    </span>
  )
}

export default function TrackedPropertyRow({
  item,
  nowMs,
  removing,
  onRemove,
}: TrackedPropertyRowProps) {
  const { property } = item

  // The open houses of the stored snapshot: only those that are scheduled and not over count
  const upcoming = getUpcomingOpenHouses(property.openHouses, nowMs).filter(
    (openHouse) => openHouse.status === D.OPEN_HOUSE_STATUS_SCHEDULED,
  )
  const next = upcoming[0]
  const moreCount = upcoming.length - 1

  return (
    <li className="p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          {property.thumbnailUrl ? (
            <img
              src={property.thumbnailUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-14 w-20 shrink-0 rounded-lg bg-slate-100 object-cover"
            />
          ) : (
            <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
              <ImageOff className="h-5 w-5" aria-hidden="true" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-slate-900">{property.address}</p>
            <p className="truncate text-sm text-slate-500">
              {property.suburb} {property.state} {property.postcode}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
              <Stat
                icon={<BedDouble className="h-4 w-4" aria-hidden="true" />}
                value={property.bedrooms}
                label={S.BEDROOMS}
              />
              <Stat
                icon={<Bath className="h-4 w-4" aria-hidden="true" />}
                value={property.bathrooms}
                label={S.BATHROOMS}
              />
              {property.carSpaces !== null && (
                <Stat
                  icon={<Car className="h-4 w-4" aria-hidden="true" />}
                  value={property.carSpaces}
                  label={S.CAR_SPACES}
                />
              )}
              <span className="font-medium text-slate-900">{property.displayPrice}</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
              <span>{A.SAVED_BY(item.saveCount)}</span>
              <span>{A.ADDED_OPEN_HOUSE(item.openHouseInterestCount)}</span>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-3 lg:w-64">
          {next ? (
            <>
              <CalendarDays className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
              <div className="min-w-0 text-sm">
                <p className="font-medium text-slate-900">{formatOpenHouseDate(next)}</p>
                <p className="text-slate-500">
                  {formatOpenHouseTime(next)}
                  {moreCount > 0 && (
                    <span className="ml-2 text-xs text-slate-400">{S.MORE_OPEN_HOUSES(moreCount)}</span>
                  )}
                </p>
              </div>
              {isOpenHouseToday(next, nowMs) && (
                <span className="shrink-0 rounded-md bg-orange-100 px-3 py-1 text-xs font-medium text-orange-700">
                  {S.TODAY}
                </span>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-400">{S.NO_UPCOMING_OPEN_HOUSE}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          <Link to={S.PROPERTY_ROUTE(property.externalId)} className={DETAILS_CLASS}>
            {A.VIEW_DETAILS}
          </Link>
          <div className="w-40">
            <ComingSoonButton label={A.ANALYTICS} />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={removing}
            aria-label={A.REMOVE_LABEL(property.address)}
            onClick={() => onRemove(item.trackedId)}
            className="text-slate-500 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{removing ? A.REMOVING : A.REMOVE}</span>
          </Button>
        </div>
      </div>
    </li>
  )
}

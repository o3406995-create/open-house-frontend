import { useState } from "react"
import { Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  useGetTrackedPropertiesQuery,
  useRemoveTrackedPropertyMutation,
  useTrackPropertyMutation,
} from "@/store/propertiesApi"
import { isNoProfile, trackedLookupParams } from "@/utils/agentProperties"
import { agentPropertiesConstants as A } from "@/common/constants"

interface TrackPropertyButtonProps {
  externalId: string
}

interface TrackedState {
  tracked: boolean
  trackedId: number | null
}

// Tracks or stops tracking one property. The list only covers the first LOOKUP_PAGE_SIZE rows and may fail to
// load, so what this button last did wins over the list. Tracking twice is harmless (the server answers 200
// for a property that is tracked already), which is also how a property outside the list becomes known.
export default function TrackPropertyButton({ externalId }: TrackPropertyButtonProps) {
  const { data, isLoading } = useGetTrackedPropertiesQuery(trackedLookupParams())
  const [trackProperty, { isLoading: tracking }] = useTrackPropertyMutation()
  const [removeTracked, { isLoading: removing }] = useRemoveTrackedPropertyMutation()
  const [message, setMessage] = useState<string | null>(null)
  const [lastAction, setLastAction] = useState<TrackedState | null>(null)

  const fromList = data?.trackedProperties.find((item) => item.property.externalId === externalId)
  const current: TrackedState = lastAction ?? {
    tracked: fromList !== undefined,
    trackedId: fromList?.trackedId ?? null,
  }
  const busy = tracking || removing

  const handleClick = async () => {
    setMessage(null)
    try {
      if (current.tracked && current.trackedId !== null) {
        await removeTracked(current.trackedId).unwrap()
        setLastAction({ tracked: false, trackedId: null })
      } else {
        const result = await trackProperty(externalId).unwrap()
        setLastAction({ tracked: true, trackedId: result.trackedId })
      }
    } catch (error) {
      setMessage(isNoProfile(error) ? A.TRACK_NO_PROFILE : A.TRACK_ERROR)
    }
  }

  return (
    <div>
      <Button
        type="button"
        variant="outline"
        disabled={isLoading || busy}
        aria-busy={busy}
        title={current.tracked ? A.TRACKED_HINT : undefined}
        onClick={() => {
          void handleClick()
        }}
        className={`h-auto min-h-9 w-full justify-center gap-2 px-3 py-2 ${
          current.tracked
            ? "border-blue-600 bg-blue-50 text-blue-700"
            : "border-blue-200 text-blue-600"
        }`}
      >
        <Eye className="h-4 w-4" aria-hidden="true" />
        <span>{current.tracked ? A.TRACKED : A.TRACK}</span>
      </Button>
      {message && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {message}
        </p>
      )}
    </div>
  )
}

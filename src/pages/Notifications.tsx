import { useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import MessageCard from "@/components/messageCard"
import ListSkeleton from "@/components/listSkeleton"
import PaginationBar from "@/components/paginationBar"
import NotificationRow from "@/components/notifications/notificationRow"
import { useAppSelector } from "@/store/hooks"
import { useGetNotificationsQuery, useMarkNotificationReadMutation } from "@/store/propertiesApi"
import {
  canSeeNotifications,
  notificationsParams,
  shouldRefreshAfterRead,
  totalPagesOf,
} from "@/utils/notifications"
import { notificationsConstants as N } from "@/common/constants"

export default function Notifications() {
  const role = useAppSelector((state) => state.auth.user?.role)
  const allowed = canSeeNotifications(role)

  const [page, setPage] = useState(1)
  const [markingId, setMarkingId] = useState<number | null>(null)
  const [failedId, setFailedId] = useState<number | null>(null)

  // For an account that has no notifications the query is skipped, not made
  const { data, currentData, isLoading, isFetching, refetch } = useGetNotificationsQuery(
    notificationsParams(page),
    {
      skip: !allowed,
      // Asked for again every minute like the bell, and whenever the page opens: a list that was
      // cached while it was empty must not stay empty while the bell already counts new ones
      pollingInterval: N.POLL_INTERVAL_MS,
      refetchOnMountOrArgChange: true,
    },
  )
  const [markRead] = useMarkNotificationReadMutation()

  // True while another page is loading (the data of the page before is still shown). It is not true
  // while the list is refreshed in the background every minute: that must not dim the list or lock
  // the buttons.
  const changingPage = isFetching && currentData === undefined

  const handleMarkRead = async (notificationId: number) => {
    setFailedId(null)
    setMarkingId(notificationId)
    try {
      await markRead(notificationId).unwrap()
    } catch (error) {
      // A notification that is gone already (404) needs no message: the list is asked for again
      if (!shouldRefreshAfterRead(error)) {
        setFailedId(notificationId)
      }
    } finally {
      setMarkingId(null)
    }
  }

  let body: ReactNode
  if (!allowed) {
    body = <MessageCard title={N.NOT_AVAILABLE_TITLE} body={N.NOT_AVAILABLE_BODY} />
  } else if (isLoading) {
    body = <ListSkeleton label={N.LOADING_LABEL} leading="dot" />
  } else if (data) {
    if (data.total === 0) {
      body = <MessageCard title={N.EMPTY_TITLE} body={N.EMPTY_BODY} />
    } else {
      const totalPages = totalPagesOf(data.total, data.pageSize)
      const from = (data.page - 1) * data.pageSize + 1
      const to = from + data.notifications.length - 1

      body = (
        <>
          <ul
            aria-label={N.LIST_LABEL}
            aria-busy={changingPage}
            className={`divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white ${
              changingPage ? "opacity-60" : ""
            }`}
          >
            {data.notifications.map((item) => (
              <NotificationRow
                key={item.notificationId}
                item={item}
                marking={markingId === item.notificationId}
                failed={failedId === item.notificationId}
                onMarkRead={(id) => {
                  void handleMarkRead(id)
                }}
              />
            ))}
          </ul>

          <PaginationBar
            label={N.PAGINATION_LABEL}
            status={N.PAGE_STATUS(from, to, data.total)}
            page={data.page}
            totalPages={totalPages}
            busy={changingPage}
            onPageChange={setPage}
            previousLabel={N.PREVIOUS}
            nextLabel={N.NEXT}
          />
        </>
      )
    }
  } else {
    body = (
      <MessageCard alert title={N.ERROR_TITLE} body={N.ERROR_BODY}>
        <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
          {N.RETRY}
        </Button>
      </MessageCard>
    )
  }

  return (
    <section className="mx-auto w-full max-w-3xl py-6">
      <h1 className="text-2xl font-semibold text-slate-900">{N.PAGE_TITLE}</h1>
      <p className="mt-1 text-sm text-slate-500">{N.PAGE_SUBTITLE}</p>
      <div className="mt-6">{body}</div>
    </section>
  )
}

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Loader2,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import api from "@/services/api";
import DropdownSelect from "@/components/ui/DropdownSelect";
import {

  approvePurchaseRequest,
  createPurchaseOrderFromRequest,
  createPurchaseRequest,
  fetchGoodsReceipts,
  fetchProcurementSummary,
  fetchPurchaseOrder,
  fetchPurchaseOrders,
  fetchPurchaseRequest,
  fetchPurchaseRequests,
  formatProcurementCurrency,
  formatProcurementStatus,
  receivePurchaseOrder,
  rejectPurchaseRequest,
  submitPurchaseRequest,
} from "@/services/procurementService";

/*
|--------------------------------------------------------------------------
| CONSTANTS
|--------------------------------------------------------------------------
*/

const TABS = [
  {
    id: "overview",
    label: "Overview",
    icon: ShoppingCart,
  },
  {
    id: "requests",
    label: "Purchase Requests",
    icon: FileText,
  },
  {
    id: "orders",
    label: "Purchase Orders",
    icon: ClipboardCheck,
  },
  {
    id: "receipts",
    label: "Goods Receipts",
    icon: PackageCheck,
  },
];

const PRIORITIES = [
  "low",
  "normal",
  "high",
  "urgent",
];

const EMPTY_REQUEST_FORM = {
  projectId: "",
  budgetCategoryId: "",
  title: "",
  description: "",
  priority: "normal",
  requiredDate: "",
  notes: "",
  items: [
    {
      itemName: "",
      description: "",
      quantity: "1",
      unit: "unit",
      estimatedUnitCost: "",
      notes: "",
    },
  ],
};

/*
|--------------------------------------------------------------------------
| HELPERS
|--------------------------------------------------------------------------
*/

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong."
  );
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    "en-NG",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  ).format(date);
}

function statusClasses(status) {
  switch (status) {
    case "approved":
    case "received":
    case "completed":
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";

    case "pending":
    case "pending_approval":
    case "partially_received":
    case "ordered":
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400";

    case "rejected":
    case "cancelled":
      return "bg-red-500/10 text-red-600 dark:text-red-400";

    case "converted":
    case "issued":
      return "bg-blue-500/10 text-blue-600 dark:text-blue-400";

    default:
      return "bg-muted text-muted-foreground";
  }
}

function priorityClasses(priority) {
  switch (priority) {
    case "urgent":
      return "bg-red-500/10 text-red-600 dark:text-red-400";

    case "high":
      return "bg-orange-500/10 text-orange-600 dark:text-orange-400";

    case "low":
      return "bg-blue-500/10 text-blue-600 dark:text-blue-400";

    default:
      return "bg-muted text-muted-foreground";
  }
}

function getRequestTotal(items) {
  return items.reduce((total, item) => {
    const quantity =
      Number(item.quantity) || 0;

    const unitCost =
      Number(item.estimatedUnitCost) || 0;

    return total + quantity * unitCost;
  }, 0);
}

/*
|--------------------------------------------------------------------------
| SMALL COMPONENTS
|--------------------------------------------------------------------------
*/

function StatusBadge({ status }) {
  return (
    <span
      className={[
        "inline-flex rounded-full px-2.5 py-1",
        "text-xs font-semibold",
        statusClasses(status),
      ].join(" ")}
    >
      {formatProcurementStatus(status)}
    </span>
  );
}

function PriorityBadge({ priority }) {
  return (
    <span
      className={[
        "inline-flex rounded-full px-2.5 py-1",
        "text-xs font-semibold",
        priorityClasses(priority),
      ].join(" ")}
    >
      {formatProcurementStatus(priority)}
    </span>
  );
}

function LoadingBlock() {
  return (
    <div className="flex min-h-[260px] items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin text-primary" />
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}) {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-8 text-center">
      <div className="mb-4 rounded-2xl bg-muted p-4">
        <Icon className="h-7 w-7 text-muted-foreground" />
      </div>

      <h3 className="text-base font-semibold">
        {title}
      </h3>

      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        {description}
      </p>

      {action ? (
        <div className="mt-5">
          {action}
        </div>
      ) : null}
    </div>
  );
}

function Modal({
  open,
  title,
  description,
  onClose,
  children,
  maxWidth = "max-w-3xl",
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4">
      <button type="button" aria-label="Close modal" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className={[
        "relative z-10 flex w-full flex-col overflow-hidden",
        "border border-border bg-background shadow-2xl",
        "max-h-[96dvh] rounded-t-[1.75rem]",
        "sm:max-h-[92vh] sm:rounded-2xl",
        maxWidth,
      ].join(" ")}>
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border bg-background/95 px-4 py-4 backdrop-blur-xl sm:px-6 sm:py-5">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold tracking-tight sm:text-xl">{title}</h2>
            {description ? <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground sm:text-sm">{description}</p> : null}
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground transition hover:bg-muted hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6">
          {children}
        </div>
      </div>
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| MAIN PAGE
|--------------------------------------------------------------------------
*/

export default function Procurement() {
  const [activeTab, setActiveTab] =
    useState("overview");

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [summary, setSummary] =
    useState(null);

  const [requests, setRequests] =
    useState([]);

  const [orders, setOrders] =
    useState([]);

  const [receipts, setReceipts] =
    useState([]);

  const [projects, setProjects] =
    useState([]);

  const [suppliers, setSuppliers] =
    useState([]);

  const [search, setSearch] =
    useState("");

  const [
    requestModalOpen,
    setRequestModalOpen,
  ] = useState(false);

  const [
    selectedRequest,
    setSelectedRequest,
  ] = useState(null);

  const [
    selectedOrder,
    setSelectedOrder,
  ] = useState(null);

  const [
    requestDetailsOpen,
    setRequestDetailsOpen,
  ] = useState(false);

  const [
    orderDetailsOpen,
    setOrderDetailsOpen,
  ] = useState(false);

  const [
    purchaseOrderModalOpen,
    setPurchaseOrderModalOpen,
  ] = useState(false);

  const [
    receiveModalOpen,
    setReceiveModalOpen,
  ] = useState(false);

  const [requestForm, setRequestForm] =
    useState(EMPTY_REQUEST_FORM);

  const [poForm, setPoForm] =
    useState({
      supplierId: "",
      expectedDate: "",
      tax: "",
      notes: "",
    });

  const [receiveForm, setReceiveForm] =
    useState({
      deliveryReference: "",
      receivedDate: "",
      notes: "",
      items: [],
    });

  const [submitting, setSubmitting] =
    useState(false);

  /*
  |--------------------------------------------------------------------------
  | LOAD DATA
  |--------------------------------------------------------------------------
  */

  const loadProcurement = useCallback(
    async ({
      silent = false,
    } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [
          summaryData,
          requestData,
          orderData,
          receiptData,
        ] = await Promise.all([
          fetchProcurementSummary(),
          fetchPurchaseRequests(),
          fetchPurchaseOrders(),
          fetchGoodsReceipts(),
        ]);

        setSummary(summaryData || {});
        setRequests(
          Array.isArray(requestData)
            ? requestData
            : []
        );
        setOrders(
          Array.isArray(orderData)
            ? orderData
            : []
        );
        setReceipts(
          Array.isArray(receiptData)
            ? receiptData
            : []
        );
      } catch (error) {
        console.error(
          "Failed to load procurement:",
          error
        );

        toast.error(
          getErrorMessage(error)
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  const loadReferenceData =
    useCallback(async () => {
      try {
        const [
          projectResponse,
          supplierResponse,
        ] = await Promise.all([
          api.get("/projects"),
          api.get("/erp/suppliers"),
        ]);

        const projectData =
          projectResponse?.data?.data ??
          projectResponse?.data ??
          [];

        const supplierData =
          supplierResponse?.data?.data ??
          supplierResponse?.data ??
          [];

        setProjects(
          Array.isArray(projectData)
            ? projectData
            : projectData?.projects || []
        );

        setSuppliers(
          Array.isArray(supplierData)
            ? supplierData
            : supplierData?.suppliers || []
        );
      } catch (error) {
        console.error(
          "Failed to load procurement reference data:",
          error
        );
      }
    }, []);

  useEffect(() => {
    loadProcurement();
    loadReferenceData();
  }, [
    loadProcurement,
    loadReferenceData,
  ]);

  /*
  |--------------------------------------------------------------------------
  | FILTERS
  |--------------------------------------------------------------------------
  */

  const filteredRequests =
    useMemo(() => {
      const query =
        search.trim().toLowerCase();

      if (!query) {
        return requests;
      }

      return requests.filter((request) => {
        return [
          request.request_number,
          request.title,
          request.project_name,
          request.status,
          request.priority,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value)
              .toLowerCase()
              .includes(query)
          );
      });
    }, [requests, search]);

  const filteredOrders =
    useMemo(() => {
      const query =
        search.trim().toLowerCase();

      if (!query) {
        return orders;
      }

      return orders.filter((order) => {
        return [
          order.po_number,
          order.project_name,
          order.supplier_name,
          order.status,
          order.delivery_status,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value)
              .toLowerCase()
              .includes(query)
          );
      });
    }, [orders, search]);

  /*
  |--------------------------------------------------------------------------
  | REQUEST FORM
  |--------------------------------------------------------------------------
  */

  function resetRequestForm() {
    setRequestForm({
      ...EMPTY_REQUEST_FORM,
      items: [
        {
          ...EMPTY_REQUEST_FORM.items[0],
        },
      ],
    });
  }

  function updateRequestItem(
    index,
    field,
    value
  ) {
    setRequestForm((current) => {
      const items = [...current.items];

      items[index] = {
        ...items[index],
        [field]: value,
      };

      return {
        ...current,
        items,
      };
    });
  }

  function addRequestItem() {
    setRequestForm((current) => ({
      ...current,
      items: [
        ...current.items,
        {
          itemName: "",
          description: "",
          quantity: "1",
          unit: "unit",
          estimatedUnitCost: "",
          notes: "",
        },
      ],
    }));
  }

  function removeRequestItem(index) {
    setRequestForm((current) => {
      if (current.items.length === 1) {
        return current;
      }

      return {
        ...current,
        items: current.items.filter(
          (_, itemIndex) =>
            itemIndex !== index
        ),
      };
    });
  }

  async function handleCreateRequest(
    event
  ) {
    event.preventDefault();

    setSubmitting(true);

    try {
      const payload = {
        projectId:
          requestForm.projectId,

        budgetCategoryId:
          requestForm.budgetCategoryId ||
          null,

        title:
          requestForm.title,

        description:
          requestForm.description,

        priority:
          requestForm.priority,

        requiredDate:
          requestForm.requiredDate ||
          null,

        notes:
          requestForm.notes,

        items:
          requestForm.items.map(
            (item) => ({
              itemName:
                item.itemName,

              description:
                item.description,

              quantity:
                Number(item.quantity),

              unit:
                item.unit || "unit",

              estimatedUnitCost:
                Number(
                  item.estimatedUnitCost
                ) || 0,

              notes:
                item.notes,
            })
          ),
      };

      await createPurchaseRequest(
        payload
      );

      toast.success(
        "Purchase request created."
      );

      setRequestModalOpen(false);
      resetRequestForm();

      await loadProcurement({
        silent: true,
      });

      setActiveTab("requests");
    } catch (error) {
      toast.error(
        getErrorMessage(error)
      );
    } finally {
      setSubmitting(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | REQUEST DETAILS
  |--------------------------------------------------------------------------
  */

  async function openRequestDetails(
    requestId
  ) {
    try {
      const request =
        await fetchPurchaseRequest(
          requestId
        );

      setSelectedRequest(request);
      setRequestDetailsOpen(true);
    } catch (error) {
      toast.error(
        getErrorMessage(error)
      );
    }
  }

  async function handleSubmitRequest() {
    if (!selectedRequest?.id) {
      return;
    }

    setSubmitting(true);

    try {
      const updated =
        await submitPurchaseRequest(
          selectedRequest.id
        );

      setSelectedRequest(updated);

      toast.success(
        "Purchase request submitted."
      );

      await loadProcurement({
        silent: true,
      });
    } catch (error) {
      toast.error(
        getErrorMessage(error)
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApproveRequest() {
    if (!selectedRequest?.id) {
      return;
    }

    setSubmitting(true);

    try {
      const updated =
        await approvePurchaseRequest(
          selectedRequest.id
        );

      setSelectedRequest(updated);

      toast.success(
        "Purchase request approved."
      );

      await loadProcurement({
        silent: true,
      });
    } catch (error) {
      toast.error(
        getErrorMessage(error)
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRejectRequest() {
    if (!selectedRequest?.id) {
      return;
    }

    const reason = window.prompt(
      "Enter the reason for rejection:"
    );

    if (!reason?.trim()) {
      return;
    }

    setSubmitting(true);

    try {
      const updated =
        await rejectPurchaseRequest(
          selectedRequest.id,
          reason
        );

      setSelectedRequest(updated);

      toast.success(
        "Purchase request rejected."
      );

      await loadProcurement({
        silent: true,
      });
    } catch (error) {
      toast.error(
        getErrorMessage(error)
      );
    } finally {
      setSubmitting(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | PURCHASE ORDER
  |--------------------------------------------------------------------------
  */

  function openCreatePOModal() {
    setPoForm({
      supplierId: "",
      expectedDate: "",
      tax: "",
      notes: "",
    });

    setPurchaseOrderModalOpen(true);
  }

  async function handleCreatePO(
    event
  ) {
    event.preventDefault();

    if (!selectedRequest?.id) {
      return;
    }

    setSubmitting(true);

    try {
      await createPurchaseOrderFromRequest(
        selectedRequest.id,
        {
          supplierId:
            poForm.supplierId,

          expectedDate:
            poForm.expectedDate ||
            null,

          tax:
            Number(poForm.tax) || 0,

          notes:
            poForm.notes,
        }
      );

      toast.success(
        "Purchase order created."
      );

      setPurchaseOrderModalOpen(false);
      setRequestDetailsOpen(false);
      setSelectedRequest(null);

      await loadProcurement({
        silent: true,
      });

      setActiveTab("orders");
    } catch (error) {
      toast.error(
        getErrorMessage(error)
      );
    } finally {
      setSubmitting(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | ORDER DETAILS / RECEIVING
  |--------------------------------------------------------------------------
  */

  async function openOrderDetails(
    orderId
  ) {
    try {
      const order =
        await fetchPurchaseOrder(
          orderId
        );

      setSelectedOrder(order);
      setOrderDetailsOpen(true);
    } catch (error) {
      toast.error(
        getErrorMessage(error)
      );
    }
  }

  function openReceiveModal() {
    if (!selectedOrder) {
      return;
    }

    setReceiveForm({
      deliveryReference: "",
      receivedDate: "",
      notes: "",
      items:
        selectedOrder.items
          ?.map((item) => {
            const remaining =
              Math.max(
                Number(item.quantity || 0) -
                  Number(
                    item.quantity_received ||
                      0
                  ),
                0
              );

            return {
              purchaseOrderItemId:
                item.id,
              itemName:
                item.item_name,
              remaining,
              quantityReceived:
                remaining > 0
                  ? String(remaining)
                  : "0",
              rejectedQuantity: "0",
              rejectionReason: "",
              notes: "",
            };
          })
          .filter(
            (item) =>
              item.remaining > 0
          ) || [],
    });

    setReceiveModalOpen(true);
  }

  function updateReceiveItem(
    index,
    field,
    value
  ) {
    setReceiveForm((current) => {
      const items = [...current.items];

      items[index] = {
        ...items[index],
        [field]: value,
      };

      return {
        ...current,
        items,
      };
    });
  }

  async function handleReceiveOrder(
    event
  ) {
    event.preventDefault();

    if (!selectedOrder?.id) {
      return;
    }

    const items =
      receiveForm.items
        .filter(
          (item) =>
            Number(
              item.quantityReceived
            ) > 0
        )
        .map((item) => ({
          purchaseOrderItemId:
            item.purchaseOrderItemId,

          quantityReceived:
            Number(
              item.quantityReceived
            ),

          rejectedQuantity:
            Number(
              item.rejectedQuantity
            ) || 0,

          rejectionReason:
            item.rejectionReason,

          notes:
            item.notes,
        }));

    if (!items.length) {
      toast.error(
        "Enter at least one received quantity."
      );

      return;
    }

    setSubmitting(true);

    try {
      const result =
        await receivePurchaseOrder(
          selectedOrder.id,
          {
            deliveryReference:
              receiveForm.deliveryReference,

            receivedDate:
              receiveForm.receivedDate ||
              null,

            notes:
              receiveForm.notes,

            items,
          }
        );

      toast.success(
        "Goods receipt recorded."
      );

      setReceiveModalOpen(false);

      if (
        result?.purchase_order
      ) {
        setSelectedOrder(
          result.purchase_order
        );
      }

      await loadProcurement({
        silent: true,
      });
    } catch (error) {
      toast.error(
        getErrorMessage(error)
      );
    } finally {
      setSubmitting(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | SUMMARY CARDS
  |--------------------------------------------------------------------------
  */

  const summaryCards = [
    {
      label:
        "Pending approval",
      value:
        summary?.pending_requests ?? 0,
      icon: AlertCircle,
    },
    {
      label:
        "Approved requests",
      value:
        summary?.approved_requests ?? 0,
      icon: CheckCircle2,
    },
    {
      label:
        "Open purchase orders",
      value:
        summary?.open_purchase_orders ??
        0,
      icon: ShoppingCart,
    },
    {
      label:
        "Partial deliveries",
      value:
        summary?.partial_deliveries ?? 0,
      icon: Truck,
    },
  ];

  /*
  |--------------------------------------------------------------------------
  | PAGE
  |--------------------------------------------------------------------------
  */

  return (
    <div className="min-h-full bg-background">
      <div className="mx-auto w-full max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
        {/* Header */}

        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-primary">
              <ShoppingCart className="h-4 w-4" />
              Procurement
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Procurement Management
            </h1>

            <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
              Manage purchase requests,
              approvals, supplier orders,
              deliveries and procurement
              spending across your projects.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                loadProcurement({
                  silent: true,
                })
              }
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:bg-muted disabled:opacity-60"
            >
              <RefreshCw
                className={[
                  "h-4 w-4",
                  refreshing
                    ? "animate-spin"
                    : "",
                ].join(" ")}
              />

              Refresh
            </button>

            <button
              type="button"
              onClick={() => {
                resetRequestForm();
                setRequestModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              New request
            </button>
          </div>
        </div>

        {/* Summary */}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.label}
                className="rounded-2xl border border-border bg-card p-5 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {card.label}
                    </p>

                    <p className="mt-3 text-2xl font-bold">
                      {card.value}
                    </p>
                  </div>

                  <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </div>
            );
          })}

          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">
              Orders this month
            </p>

            <p className="mt-3 text-xl font-bold">
              {formatProcurementCurrency(
                summary?.month_order_value
              )}
            </p>
          </div>
        </div>

        {/* Tabs */}

        <div className="overflow-x-auto">
          <div className="flex min-w-max gap-1 rounded-2xl border border-border bg-card p-1.5">
            {TABS.map((tab) => {
              const Icon = tab.icon;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSearch("");
                  }}
                  className={[
                    "inline-flex items-center gap-2",
                    "rounded-xl px-4 py-2.5",
                    "text-sm font-semibold transition",
                    activeTab === tab.id
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  ].join(" ")}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <LoadingBlock />
        ) : (
          <>
            {/* OVERVIEW */}

            {activeTab ===
              "overview" && (
              <div className="grid gap-6 xl:grid-cols-2">
                <section className="rounded-2xl border border-border bg-card shadow-sm">
                  <div className="flex items-center justify-between border-b border-border p-5">
                    <div>
                      <h2 className="font-semibold">
                        Recent requests
                      </h2>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Latest procurement
                        requests.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setActiveTab(
                          "requests"
                        )
                      }
                      className="text-sm font-semibold text-primary"
                    >
                      View all
                    </button>
                  </div>

                  {requests.length ? (
                    <div className="divide-y divide-border">
                      {requests
                        .slice(0, 5)
                        .map((request) => (
                          <button
                            key={request.id}
                            type="button"
                            onClick={() =>
                              openRequestDetails(
                                request.id
                              )
                            }
                            className="flex w-full items-center justify-between gap-4 p-5 text-left transition hover:bg-muted/40"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold">
                                {request.title}
                              </p>

                              <p className="mt-1 truncate text-xs text-muted-foreground">
                                {request.request_number}
                                {" • "}
                                {request.project_name}
                              </p>
                            </div>

                            <StatusBadge
                              status={
                                request.status
                              }
                            />
                          </button>
                        ))}
                    </div>
                  ) : (
                    <div className="p-5 text-sm text-muted-foreground">
                      No purchase requests
                      yet.
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-border bg-card shadow-sm">
                  <div className="flex items-center justify-between border-b border-border p-5">
                    <div>
                      <h2 className="font-semibold">
                        Recent orders
                      </h2>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Latest supplier
                        purchase orders.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setActiveTab("orders")
                      }
                      className="text-sm font-semibold text-primary"
                    >
                      View all
                    </button>
                  </div>

                  {orders.length ? (
                    <div className="divide-y divide-border">
                      {orders
                        .slice(0, 5)
                        .map((order) => (
                          <button
                            key={order.id}
                            type="button"
                            onClick={() =>
                              openOrderDetails(
                                order.id
                              )
                            }
                            className="flex w-full items-center justify-between gap-4 p-5 text-left transition hover:bg-muted/40"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold">
                                {order.po_number}
                              </p>

                              <p className="mt-1 truncate text-xs text-muted-foreground">
                                {order.supplier_name ||
                                  "No supplier"}
                                {" • "}
                                {formatProcurementCurrency(
                                  order.total
                                )}
                              </p>
                            </div>

                            <StatusBadge
                              status={
                                order.delivery_status ||
                                order.status
                              }
                            />
                          </button>
                        ))}
                    </div>
                  ) : (
                    <div className="p-5 text-sm text-muted-foreground">
                      No purchase orders
                      yet.
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* REQUESTS */}

            {activeTab ===
              "requests" && (
              <section className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative w-full sm:max-w-md">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                    <input
                      value={search}
                      onChange={(event) =>
                        setSearch(
                          event.target.value
                        )
                      }
                      placeholder="Search purchase requests..."
                      className="w-full rounded-xl border border-border bg-card py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-primary"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      resetRequestForm();
                      setRequestModalOpen(
                        true
                      );
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
                  >
                    <Plus className="h-4 w-4" />
                    New request
                  </button>
                </div>

                {!filteredRequests.length ? (
                  <EmptyState
                    icon={FileText}
                    title="No purchase requests"
                    description="Create your first purchase request to start the procurement workflow."
                  />
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[900px] text-left">
                        <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                          <tr>
                            <th className="px-5 py-4">
                              Request
                            </th>
                            <th className="px-5 py-4">
                              Project
                            </th>
                            <th className="px-5 py-4">
                              Priority
                            </th>
                            <th className="px-5 py-4">
                              Status
                            </th>
                            <th className="px-5 py-4">
                              Required
                            </th>
                            <th className="px-5 py-4 text-right">
                              Estimate
                            </th>
                            <th className="w-12 px-5 py-4" />
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-border">
                          {filteredRequests.map(
                            (request) => (
                              <tr
                                key={
                                  request.id
                                }
                                className="transition hover:bg-muted/30"
                              >
                                <td className="px-5 py-4">
                                  <p className="font-semibold">
                                    {
                                      request.title
                                    }
                                  </p>

                                  <p className="mt-1 text-xs text-muted-foreground">
                                    {
                                      request.request_number
                                    }
                                  </p>
                                </td>

                                <td className="px-5 py-4 text-sm">
                                  {request.project_name ||
                                    "—"}
                                </td>

                                <td className="px-5 py-4">
                                  <PriorityBadge
                                    priority={
                                      request.priority
                                    }
                                  />
                                </td>

                                <td className="px-5 py-4">
                                  <StatusBadge
                                    status={
                                      request.status
                                    }
                                  />
                                </td>

                                <td className="px-5 py-4 text-sm text-muted-foreground">
                                  {formatDate(
                                    request.required_date
                                  )}
                                </td>

                                <td className="px-5 py-4 text-right font-semibold">
                                  {formatProcurementCurrency(
                                    request.estimated_total
                                  )}
                                </td>

                                <td className="px-5 py-4">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openRequestDetails(
                                        request.id
                                      )
                                    }
                                    className="rounded-lg p-2 transition hover:bg-muted"
                                  >
                                    <ChevronRight className="h-4 w-4" />
                                  </button>
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* ORDERS */}

            {activeTab ===
              "orders" && (
              <section className="space-y-4">
                <div className="relative w-full sm:max-w-md">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <input
                    value={search}
                    onChange={(event) =>
                      setSearch(
                        event.target.value
                      )
                    }
                    placeholder="Search purchase orders..."
                    className="w-full rounded-xl border border-border bg-card py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-primary"
                  />
                </div>

                {!filteredOrders.length ? (
                  <EmptyState
                    icon={ShoppingCart}
                    title="No purchase orders"
                    description="Approved purchase requests can be converted into supplier purchase orders."
                  />
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[900px] text-left">
                        <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                          <tr>
                            <th className="px-5 py-4">
                              PO
                            </th>
                            <th className="px-5 py-4">
                              Supplier
                            </th>
                            <th className="px-5 py-4">
                              Project
                            </th>
                            <th className="px-5 py-4">
                              Status
                            </th>
                            <th className="px-5 py-4">
                              Delivery
                            </th>
                            <th className="px-5 py-4 text-right">
                              Total
                            </th>
                            <th className="w-12 px-5 py-4" />
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-border">
                          {filteredOrders.map(
                            (order) => (
                              <tr
                                key={order.id}
                                className="transition hover:bg-muted/30"
                              >
                                <td className="px-5 py-4 font-semibold">
                                  {order.po_number}
                                </td>

                                <td className="px-5 py-4 text-sm">
                                  {order.supplier_name ||
                                    "—"}
                                </td>

                                <td className="px-5 py-4 text-sm">
                                  {order.project_name ||
                                    "—"}
                                </td>

                                <td className="px-5 py-4">
                                  <StatusBadge
                                    status={
                                      order.status
                                    }
                                  />
                                </td>

                                <td className="px-5 py-4">
                                  <StatusBadge
                                    status={
                                      order.delivery_status
                                    }
                                  />
                                </td>

                                <td className="px-5 py-4 text-right font-semibold">
                                  {formatProcurementCurrency(
                                    order.total
                                  )}
                                </td>

                                <td className="px-5 py-4">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openOrderDetails(
                                        order.id
                                      )
                                    }
                                    className="rounded-lg p-2 transition hover:bg-muted"
                                  >
                                    <ChevronRight className="h-4 w-4" />
                                  </button>
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* RECEIPTS */}

            {activeTab ===
              "receipts" && (
              <>
                {!receipts.length ? (
                  <EmptyState
                    icon={PackageCheck}
                    title="No goods receipts"
                    description="Goods receipts will appear here when deliveries are recorded against purchase orders."
                  />
                ) : (
                  <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                    {receipts.map(
                      (receipt) => (
                        <div
                          key={receipt.id}
                          className="rounded-2xl border border-border bg-card p-5 shadow-sm"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-semibold">
                                {
                                  receipt.receipt_number
                                }
                              </p>

                              <p className="mt-1 text-xs text-muted-foreground">
                                {receipt.po_number}
                              </p>
                            </div>

                            <StatusBadge
                              status={
                                receipt.status
                              }
                            />
                          </div>

                          <div className="mt-5 space-y-3 text-sm">
                            <div className="flex justify-between gap-4">
                              <span className="text-muted-foreground">
                                Project
                              </span>
                              <span className="text-right font-medium">
                                {receipt.project_name ||
                                  "—"}
                              </span>
                            </div>

                            <div className="flex justify-between gap-4">
                              <span className="text-muted-foreground">
                                Received
                              </span>
                              <span className="font-medium">
                                {formatDate(
                                  receipt.received_date
                                )}
                              </span>
                            </div>

                            <div className="flex justify-between gap-4">
                              <span className="text-muted-foreground">
                                Delivery ref
                              </span>
                              <span className="font-medium">
                                {receipt.delivery_reference ||
                                  "—"}
                              </span>
                            </div>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* CREATE REQUEST */}

      <Modal
        open={requestModalOpen}
        title="New Purchase Request"
        description="Request materials, equipment or services for a project."
        onClose={() =>
          !submitting &&
          setRequestModalOpen(false)
        }
        maxWidth="max-w-4xl"
      >
        <form
          onSubmit={handleCreateRequest}
          className="space-y-5 sm:space-y-6"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm font-medium">
                Project *
              </span>

              <DropdownSelect
                required
                value={
                  requestForm.projectId
                }
                onChange={(event) =>
                  setRequestForm(
                    (current) => ({
                      ...current,
                      projectId:
                        event.target.value,
                    })
                  )
                }
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 sm:text-sm"
              >
                <option value="">
                  Select project
                </option>

                {projects.map(
                  (project) => (
                    <option
                      key={project.id}
                      value={project.id}
                    >
                      {project.name}
                    </option>
                  )
                )}
              </DropdownSelect>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">
                Priority
              </span>

              <DropdownSelect
                value={
                  requestForm.priority
                }
                onChange={(event) =>
                  setRequestForm(
                    (current) => ({
                      ...current,
                      priority:
                        event.target.value,
                    })
                  )
                }
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 sm:text-sm"
              >
                {PRIORITIES.map(
                  (priority) => (
                    <option
                      key={priority}
                      value={priority}
                    >
                      {formatProcurementStatus(
                        priority
                      )}
                    </option>
                  )
                )}
              </DropdownSelect>
            </label>
          </div>

          <label className="block space-y-2">
            <span className="text-sm font-medium">
              Request title *
            </span>

            <input
              required
              value={requestForm.title}
              onChange={(event) =>
                setRequestForm(
                  (current) => ({
                    ...current,
                    title:
                      event.target.value,
                  })
                )
              }
              placeholder="e.g. Cement for foundation works"
              className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 sm:text-sm"
            />
          </label>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm font-medium">
                Required date
              </span>

              <input
                type="date"
                value={
                  requestForm.requiredDate
                }
                onChange={(event) =>
                  setRequestForm(
                    (current) => ({
                      ...current,
                      requiredDate:
                        event.target.value,
                    })
                  )
                }
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 sm:text-sm"
              />
            </label>
          </div>

          <label className="block space-y-2">
            <span className="text-sm font-medium">
              Description
            </span>

            <textarea
              rows={3}
              value={
                requestForm.description
              }
              onChange={(event) =>
                setRequestForm(
                  (current) => ({
                    ...current,
                    description:
                      event.target.value,
                  })
                )
              }
              className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
            />
          </label>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-semibold">
                  Request items
                </h3>

                <p className="mt-1 text-xs text-muted-foreground">
                  Add everything required
                  for this request.
                </p>
              </div>

              <button
                type="button"
                onClick={addRequestItem}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"
              >
                <Plus className="h-3.5 w-3.5" />
                Add item
              </button>
            </div>

            <div className="space-y-3">
              {requestForm.items.map(
                (item, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-border bg-muted/20 p-4"
                  >
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-12">
                      <div className="col-span-2 md:col-span-4">
                        <input
                          required
                          value={
                            item.itemName
                          }
                          onChange={(
                            event
                          ) =>
                            updateRequestItem(
                              index,
                              "itemName",
                              event.target
                                .value
                            )
                          }
                          placeholder="Item name"
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                        />
                      </div>

                      <div className="col-span-1 md:col-span-2">
                        <input
                          required
                          min="0.001"
                          step="any"
                          type="number"
                          value={
                            item.quantity
                          }
                          onChange={(
                            event
                          ) =>
                            updateRequestItem(
                              index,
                              "quantity",
                              event.target
                                .value
                            )
                          }
                          placeholder="Qty"
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                        />
                      </div>

                      <div className="col-span-1 md:col-span-2">
                        <input
                          value={item.unit}
                          onChange={(
                            event
                          ) =>
                            updateRequestItem(
                              index,
                              "unit",
                              event.target
                                .value
                            )
                          }
                          placeholder="Unit"
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                        />
                      </div>

                      <div className="col-span-2 md:col-span-3">
                        <input
                          min="0"
                          step="any"
                          type="number"
                          value={
                            item.estimatedUnitCost
                          }
                          onChange={(
                            event
                          ) =>
                            updateRequestItem(
                              index,
                              "estimatedUnitCost",
                              event.target
                                .value
                            )
                          }
                          placeholder="Unit cost"
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                        />
                      </div>

                      <div className="flex items-center justify-end md:col-span-1">
                        <button
                          type="button"
                          onClick={() =>
                            removeRequestItem(
                              index
                            )
                          }
                          disabled={
                            requestForm.items
                              .length === 1
                          }
                          className="rounded-lg p-2 text-muted-foreground hover:bg-red-500/10 hover:text-red-500 disabled:opacity-30"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>

            <div className="mt-4 flex justify-end">
              <div className="rounded-xl bg-muted px-4 py-3 text-right">
                <p className="text-xs text-muted-foreground">
                  Estimated total
                </p>

                <p className="mt-1 text-lg font-bold">
                  {formatProcurementCurrency(
                    getRequestTotal(
                      requestForm.items
                    )
                  )}
                </p>
              </div>
            </div>
          </div>

          <label className="block space-y-2">
            <span className="text-sm font-medium">
              Notes
            </span>

            <textarea
              rows={3}
              value={requestForm.notes}
              onChange={(event) =>
                setRequestForm(
                  (current) => ({
                    ...current,
                    notes:
                      event.target.value,
                  })
                )
              }
              className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
            />
          </label>

          <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={submitting}
              onClick={() =>
                setRequestModalOpen(false)
              }
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}

              Create request
            </button>
          </div>
        </form>
      </Modal>

      {/* REQUEST DETAILS */}

      <Modal
        open={requestDetailsOpen}
        title={
          selectedRequest?.title ||
          "Purchase Request"
        }
        description={
          selectedRequest?.request_number
        }
        onClose={() =>
          !submitting &&
          setRequestDetailsOpen(false)
        }
      >
        {selectedRequest ? (
          <div className="space-y-5 sm:space-y-6">
            <div className="flex flex-wrap gap-2">
              <StatusBadge
                status={
                  selectedRequest.status
                }
              />

              <PriorityBadge
                priority={
                  selectedRequest.priority
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-muted/40 p-4">
                <p className="text-xs text-muted-foreground">
                  Project
                </p>

                <p className="mt-1 font-semibold">
                  {selectedRequest.project_name ||
                    "—"}
                </p>
              </div>

              <div className="rounded-xl bg-muted/40 p-4">
                <p className="text-xs text-muted-foreground">
                  Estimated total
                </p>

                <p className="mt-1 font-semibold">
                  {formatProcurementCurrency(
                    selectedRequest.estimated_total
                  )}
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-3 font-semibold">
                Items
              </h3>

              <div className="space-y-2">
                {selectedRequest.items?.map(
                  (item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-medium">
                          {item.item_name}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.quantity}{" "}
                          {item.unit} ×{" "}
                          {formatProcurementCurrency(
                            item.estimated_unit_cost
                          )}
                        </p>
                      </div>

                      <p className="font-semibold">
                        {formatProcurementCurrency(
                          item.estimated_total
                        )}
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>

            {selectedRequest.rejection_reason ? (
              <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
                <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                  Rejection reason
                </p>

                <p className="mt-1 text-sm">
                  {
                    selectedRequest.rejection_reason
                  }
                </p>
              </div>
            ) : null}

            <div className="flex flex-col gap-2 border-t border-border pt-5 sm:flex-row sm:flex-wrap sm:justify-end">
              {[
                "draft",
                "rejected",
              ].includes(
                selectedRequest.status
              ) ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={
                    handleSubmitRequest
                  }
                  className="min-h-11 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60 sm:w-auto"
                >
                  Submit for approval
                </button>
              ) : null}

              {selectedRequest.status ===
              "pending_approval" ? (
                <>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={
                      handleRejectRequest
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 px-4 py-2.5 text-sm font-semibold text-red-600"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={
                      handleApproveRequest
                    }
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground sm:w-auto"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </button>
                </>
              ) : null}

              {selectedRequest.status ===
              "approved" ? (
                <button
                  type="button"
                  onClick={
                    openCreatePOModal
                  }
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground sm:w-auto"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Create purchase order
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* CREATE PURCHASE ORDER */}

      <Modal
        open={purchaseOrderModalOpen}
        title="Create Purchase Order"
        description="Convert this approved request into a supplier order."
        onClose={() =>
          !submitting &&
          setPurchaseOrderModalOpen(
            false
          )
        }
      >
        <form
          onSubmit={handleCreatePO}
          className="space-y-5"
        >
          <label className="block space-y-2">
            <span className="text-sm font-medium">
              Supplier *
            </span>

            <DropdownSelect
              required
              value={poForm.supplierId}
              onChange={(event) =>
                setPoForm((current) => ({
                  ...current,
                  supplierId:
                    event.target.value,
                }))
              }
              className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 sm:text-sm"
            >
              <option value="">
                Select supplier
              </option>

              {suppliers.map(
                (supplier) => (
                  <option
                    key={supplier.id}
                    value={supplier.id}
                  >
                    {supplier.name}
                  </option>
                )
              )}
            </DropdownSelect>
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm font-medium">
                Expected delivery
              </span>

              <input
                type="date"
                value={
                  poForm.expectedDate
                }
                onChange={(event) =>
                  setPoForm(
                    (current) => ({
                      ...current,
                      expectedDate:
                        event.target.value,
                    })
                  )
                }
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 sm:text-sm"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">
                Tax
              </span>

              <input
                type="number"
                min="0"
                step="any"
                value={poForm.tax}
                onChange={(event) =>
                  setPoForm(
                    (current) => ({
                      ...current,
                      tax:
                        event.target.value,
                    })
                  )
                }
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 sm:text-sm"
              />
            </label>
          </div>

          <label className="block space-y-2">
            <span className="text-sm font-medium">
              Notes
            </span>

            <textarea
              rows={3}
              value={poForm.notes}
              onChange={(event) =>
                setPoForm((current) => ({
                  ...current,
                  notes:
                    event.target.value,
                }))
              }
              className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
            />
          </label>

          <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() =>
                setPurchaseOrderModalOpen(
                  false
                )
              }
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-11 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60 sm:w-auto"
            >
              Create purchase order
            </button>
          </div>
        </form>
      </Modal>

      {/* ORDER DETAILS */}

      <Modal
        open={orderDetailsOpen}
        title={
          selectedOrder?.po_number ||
          "Purchase Order"
        }
        description={
          selectedOrder?.supplier_name ||
          ""
        }
        onClose={() =>
          setOrderDetailsOpen(false)
        }
      >
        {selectedOrder ? (
          <div className="space-y-5 sm:space-y-6">
            <div className="flex flex-wrap gap-2">
              <StatusBadge
                status={
                  selectedOrder.status
                }
              />

              <StatusBadge
                status={
                  selectedOrder.delivery_status
                }
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-muted/40 p-4">
                <p className="text-xs text-muted-foreground">
                  Project
                </p>

                <p className="mt-1 font-semibold">
                  {selectedOrder.project_name ||
                    "—"}
                </p>
              </div>

              <div className="rounded-xl bg-muted/40 p-4">
                <p className="text-xs text-muted-foreground">
                  Expected
                </p>

                <p className="mt-1 font-semibold">
                  {formatDate(
                    selectedOrder.expected_date
                  )}
                </p>
              </div>

              <div className="rounded-xl bg-muted/40 p-4">
                <p className="text-xs text-muted-foreground">
                  Total
                </p>

                <p className="mt-1 font-semibold">
                  {formatProcurementCurrency(
                    selectedOrder.total
                  )}
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-3 font-semibold">
                Order items
              </h3>

              <div className="space-y-2">
                {selectedOrder.items?.map(
                  (item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-border bg-muted/20 p-4 sm:p-5"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row">
                        <div>
                          <p className="font-medium">
                            {item.item_name}
                          </p>

                          <p className="mt-1 text-xs text-muted-foreground">
                            Ordered:{" "}
                            {item.quantity}{" "}
                            {item.unit}
                          </p>
                        </div>

                        <div className="text-left sm:text-right">
                          <p className="font-semibold">
                            {formatProcurementCurrency(
                              item.line_total
                            )}
                          </p>

                          <p className="mt-1 text-xs text-muted-foreground">
                            Received:{" "}
                            {item.quantity_received ||
                              0}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            {![
              "received",
              "cancelled",
              "closed",
            ].includes(
              selectedOrder.status
            ) ? (
              <div className="border-t border-border pt-5 sm:flex sm:justify-end">
                <button
                  type="button"
                  onClick={openReceiveModal}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground sm:w-auto"
                >
                  <Truck className="h-4 w-4" />
                  Record delivery
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      {/* RECEIVE GOODS */}

      <Modal
        open={receiveModalOpen}
        title="Record Goods Receipt"
        description={
          selectedOrder?.po_number
        }
        onClose={() =>
          !submitting &&
          setReceiveModalOpen(false)
        }
        maxWidth="max-w-4xl"
      >
        <form
          onSubmit={handleReceiveOrder}
          className="space-y-5 sm:space-y-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm font-medium">
                Delivery reference
              </span>

              <input
                value={
                  receiveForm.deliveryReference
                }
                onChange={(event) =>
                  setReceiveForm(
                    (current) => ({
                      ...current,
                      deliveryReference:
                        event.target.value,
                    })
                  )
                }
                placeholder="Delivery note / waybill"
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 sm:text-sm"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">
                Received date
              </span>

              <input
                type="date"
                value={
                  receiveForm.receivedDate
                }
                onChange={(event) =>
                  setReceiveForm(
                    (current) => ({
                      ...current,
                      receivedDate:
                        event.target.value,
                    })
                  )
                }
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 sm:text-sm"
              />
            </label>
          </div>

          <div>
            <h3 className="mb-3 font-semibold">
              Delivered items
            </h3>

            <div className="space-y-3">
              {receiveForm.items.map(
                (item, index) => (
                  <div
                    key={
                      item.purchaseOrderItemId
                    }
                    className="rounded-2xl border border-border bg-muted/20 p-4 sm:p-5"
                  >
                    <div className="mb-3">
                      <p className="font-medium">
                        {item.itemName}
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Remaining:{" "}
                        {item.remaining}
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-2">
                        <span className="text-xs font-medium">
                          Received
                        </span>

                        <input
                          type="number"
                          min="0"
                          max={
                            item.remaining
                          }
                          step="any"
                          value={
                            item.quantityReceived
                          }
                          onChange={(
                            event
                          ) =>
                            updateReceiveItem(
                              index,
                              "quantityReceived",
                              event.target
                                .value
                            )
                          }
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                        />
                      </label>

                      <label className="space-y-2">
                        <span className="text-xs font-medium">
                          Rejected
                        </span>

                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={
                            item.rejectedQuantity
                          }
                          onChange={(
                            event
                          ) =>
                            updateReceiveItem(
                              index,
                              "rejectedQuantity",
                              event.target
                                .value
                            )
                          }
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                        />
                      </label>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>

          <label className="block space-y-2">
            <span className="text-sm font-medium">
              Receipt notes
            </span>

            <textarea
              rows={3}
              value={receiveForm.notes}
              onChange={(event) =>
                setReceiveForm(
                  (current) => ({
                    ...current,
                    notes:
                      event.target.value,
                  })
                )
              }
              className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
            />
          </label>

          <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() =>
                setReceiveModalOpen(false)
              }
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PackageCheck className="h-4 w-4" />
              )}

              Record receipt
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
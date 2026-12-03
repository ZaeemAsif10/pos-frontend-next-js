"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  IconBox,
  IconPlus,
  IconSearch,
  IconLayoutGrid,
  IconLayoutList,
  IconDotsVertical,
  IconBarcode,
  IconTag,
  IconBuildingFactory2,
  IconBuildingStore,
  IconEdit,
  IconTrash,
  IconRefresh,
  IconLoader2,
  IconCheck,
  IconAlertTriangle,
  IconCoins,
  IconLayersLinked,
  IconArrowRight,
  IconCopy,
  IconX,
  IconAdjustmentsHorizontal,
  IconFileBarcode,
  IconBuildingWarehouse,
  IconPhoto,
  IconEye,
} from "@tabler/icons-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { DataTablePagination } from "@/components/ui/data-table-pagination";
import { useLookupData } from "@/hooks/use-lookup-data";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/auth-context";
import {
  productService,
  type ProductListItem,
  type ProductDetailItem,
  type CategoryItem,
  type BrandItem,
  type ProductStats,
  type ProductCreatePayload,
  type ProductUpdatePayload,
  type ProductUOMConversionItem,
} from "@/services/product.service";
import { branchService, type BranchItem } from "@/services/branch.service";
import { attachmentService } from "@/services/attachment.service";
import { FbrHsCodePicker } from "@/components/products/fbr-hs-code-picker";

const DEFAULT_PRODUCT_IMAGE = "/images/default-product.svg";

export default function ProductsPage() {
  const { user, tenant } = useAuth();
  const userPerms = tenant?.permissions || [];
  const userRole = tenant?.role_name || "";
  const isOwnerOrAdmin =
    user?.is_superadmin ||
    userRole.toLowerCase() === "admin" ||
    userRole.toLowerCase() === "owner" ||
    userPerms.includes("*");

  const canCreateProduct = isOwnerOrAdmin || userPerms.includes("products:create");
  const canEditProduct = isOwnerOrAdmin || userPerms.includes("products:edit");
  const canDeleteProduct = isOwnerOrAdmin || userPerms.includes("products:delete");

  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [stats, setStats] = useState<ProductStats>({
    total_products: 0,
    total_inventory_value: 0,
    low_stock_count: 0,
    out_of_stock_count: 0,
  });
  const { data: categories, refetch: refetchCategories } = useLookupData("categories");
  const { data: brands, refetch: refetchBrands } = useLookupData("brands");
  const { data: branches } = useLookupData("branches");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [stockFilter, setStockFilter] = useState<string>("all");

  // Pagination State
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalProducts, setTotalProducts] = useState(0);

  // Product Add / Edit Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<string>("general");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Product Form State
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [categoryId, setCategoryId] = useState<number | 0>(0);
  const [brandId, setBrandId] = useState<number | 0>(0);
  const [baseUnit, setBaseUnit] = useState("Piece");
  const [costPrice, setCostPrice] = useState<number | "">(0);
  const [retailPrice, setRetailPrice] = useState<number | "">(0);
  const [wholesalePrice, setWholesalePrice] = useState<number | "">(0);
  const [minPrice, setMinPrice] = useState<number | "">("");
  const [taxRate, setTaxRate] = useState<number | "">(0);
  const [isThirdSchedule, setIsThirdSchedule] = useState(false);
  const [pctCode, setPctCode] = useState("");
  const [isDigitalInvoiceProduct, setIsDigitalInvoiceProduct] = useState(false);
  const [hsCode, setHsCode] = useState("");
  const [fbrUom, setFbrUom] = useState("");
  const [hsCodesList, setHsCodesList] = useState<{ hs_code: string; description: string }[]>([
    { hs_code: "0304.7400", description: "Fish fillets and other fish meat (frozen)" },
    { hs_code: "0401.1000", description: "Milk and cream, not concentrated" },
    { hs_code: "0402.2100", description: "Milk powder and dairy products" },
    { hs_code: "0902.3000", description: "Black tea (fermented) in retail packings" },
    { hs_code: "1006.3010", description: "Basmati rice (semi-milled or wholly milled)" },
    { hs_code: "1101.0010", description: "Wheat flour (Atta / Maida)" },
    { hs_code: "1511.9030", description: "Cooking oil & RBD palm olein" },
    { hs_code: "1516.2020", description: "Vegetable ghee / vanaspati" },
    { hs_code: "1701.9910", description: "White crystalline cane sugar" },
    { hs_code: "1905.3100", description: "Sweet biscuits and bakery products" },
    { hs_code: "2103.9000", description: "Spices, sauces, mixed condiments & masala" },
    { hs_code: "2201.1020", description: "Mineral water & aerated waters" },
    { hs_code: "2202.1010", description: "Carbonated beverages & soft drinks" },
    { hs_code: "3004.9099", description: "Medicaments & pharmaceutical retail goods" },
    { hs_code: "3401.1100", description: "Toilet soap & personal care bars" },
    { hs_code: "3402.2000", description: "Washing preparations & detergents" },
    { hs_code: "9999.0000", description: "General retail / miscellaneous taxable goods" },
  ]);
  const [fbrUomsList, setFbrUomsList] = useState<string[]>([
    "Numbers, pieces, units",
    "KG",
    "Gram",
    "Litre",
    "Millilitre",
    "Meter",
    "Dozen",
    "Box",
    "Carton",
    "Pack",
    "Pair",
    "Set",
    "Sq. Meter",
    "Ton",
  ]);
  const [reloadingHsCodes, setReloadingHsCodes] = useState(false);
  const [loadingHsUoms, setLoadingHsUoms] = useState(false);
  const [loadingSaleTypes, setLoadingSaleTypes] = useState(false);
  const [loadingRates, setLoadingRates] = useState(false);
  const [loadingSroSchedules, setLoadingSroSchedules] = useState(false);
  const [loadingSroItems, setLoadingSroItems] = useState(false);
  const [fbrSaleType, setFbrSaleType] = useState("Goods at Standard Rate (default)");
  const [fbrTransTypeId, setFbrTransTypeId] = useState<number | null>(75);
  const [fbrRateId, setFbrRateId] = useState<number | null>(413);
  const [fbrRateDesc, setFbrRateDesc] = useState("18%");
  const [fbrSroScheduleNo, setFbrSroScheduleNo] = useState("");
  const [fbrSroId, setFbrSroId] = useState<number | null>(null);
  const [fbrSroItemSerialNo, setFbrSroItemSerialNo] = useState("");
  const [fbrFixedNotifiedValue, setFbrFixedNotifiedValue] = useState<number | "">(0);
  const [fbrFedPayable, setFbrFedPayable] = useState<number | "">(0);
  const [fbrExtraTax, setFbrExtraTax] = useState<number | "">(0);
  const [fbrSaleTypesList, setFbrSaleTypesList] = useState<{ id: number; description: string }[]>([
    { id: 75, description: "Goods at Standard Rate (default)" },
    { id: 24, description: "Goods at Reduced Rate" },
    { id: 81, description: "Exempt Goods" },
    { id: 82, description: "Goods at zero-rate" },
    { id: 80, description: "3rd Schedule Goods" },
    { id: 77, description: "Goods (FED in ST Mode)" },
    { id: 18, description: "Services" },
  ]);
  const [fbrRatesList, setFbrRatesList] = useState<{ rate_id: number; rate_desc: string; rate_value?: number }[]>([
    { rate_id: 413, rate_desc: "18%", rate_value: 18 },
    { rate_id: 414, rate_desc: "12%", rate_value: 12 },
    { rate_id: 415, rate_desc: "0%", rate_value: 0 },
    { rate_id: 416, rate_desc: "Exempt", rate_value: 0 },
  ]);
  const [fbrSroList, setFbrSroList] = useState<{ sro_id: number; sro_desc: string }[]>([]);
  const [fbrSroItemsList, setFbrSroItemsList] = useState<{ sro_item_id: number | string; sro_item_desc: string }[]>([]);

  const loadUomsForHsCode = async (code: string, keepCurrentIfValid = false) => {
    const clean = code.trim();
    if (!clean) {
      setFbrUom("");
      return;
    }
    setLoadingHsUoms(true);
    try {
      const res = await branchService.getFbrHsCodeUoms(clean, branches[0]?.id);
      if (res.uoms?.length) {
        setFbrUomsList(res.uoms);
        setFbrUom((prev) => {
          if (keepCurrentIfValid && prev && res.uoms.includes(prev)) return prev;
          if (res.uoms.length === 1) return res.uoms[0];
          return res.uoms.includes(prev) ? prev : res.uoms[0];
        });
      }
    } catch {
      // keep existing UOM list
    } finally {
      setLoadingHsUoms(false);
    }
  };
  const [hasBatches, setHasBatches] = useState(false);
  const [reorderLevel, setReorderLevel] = useState<number>(5);
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [uomConversions, setUomConversions] = useState<ProductUOMConversionItem[]>([]);
  const [initialStocks, setInitialStocks] = useState<Record<number, number>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Product 360 Stock Modal
  const [detailProduct, setDetailProduct] = useState<ProductDetailItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [stockEditBranchId, setStockEditBranchId] = useState<number | null>(null);
  const [stockEditQty, setStockEditQty] = useState<number>(0);
  const [isUpdatingStock, setIsUpdatingStock] = useState(false);

  // Quick Category & Brand Modals
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [categoryModalTab, setCategoryModalTab] = useState<"list" | "create">("list");
  const [categorySearchQuery, setCategorySearchQuery] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryCode, setCategoryCode] = useState("");
  const [categoryDesc, setCategoryDesc] = useState("");
  const [categoryParentId, setCategoryParentId] = useState<number | 0>(0);

  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [brandModalTab, setBrandModalTab] = useState<"list" | "create">("list");
  const [brandSearchQuery, setBrandSearchQuery] = useState("");
  const [brandCategoryId, setBrandCategoryId] = useState<number>(0);
  const [brandName, setBrandName] = useState("");
  const [brandCode, setBrandCode] = useState("");
  const [brandOrigin, setBrandOrigin] = useState("Pakistan");

  // Delete State
  const [deletingProduct, setDeletingProduct] = useState<ProductListItem | null>(null);
  const [isDeletingProduct, setIsDeletingProduct] = useState(false);
  const [isSavingQuickCategory, setIsSavingQuickCategory] = useState(false);
  const [isSavingQuickBrand, setIsSavingQuickBrand] = useState(false);

  const [initialLoading, setInitialLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);

  // Load products list from backend
  const loadProducts = useCallback(
    async (isInitial = false) => {
      try {
        if (isInitial) {
          setInitialLoading(true);
        } else {
          setIsFetching(true);
        }

        const prodRes = await productService.listProducts({
          search: search.trim() || undefined,
          category_id: categoryFilter !== "all" ? Number(categoryFilter) : undefined,
          brand_id: brandFilter !== "all" ? Number(brandFilter) : undefined,
          stock_status: stockFilter !== "all" ? stockFilter : undefined,
          page,
          size: pageSize,
        });

        setProducts(prodRes.items || []);
        setTotalProducts(prodRes.total || 0);
        if (prodRes.stats) {
          setStats(prodRes.stats);
        }
      } catch (err: any) {
        toast.error(err?.detail || err?.message || "Failed to load product catalogue");
      } finally {
        setInitialLoading(false);
        setIsFetching(false);
        setLoading(false);
      }
    },
    [search, categoryFilter, brandFilter, stockFilter, page, pageSize]
  );

  // Mount effect: initial products fetch
  const isInitialMount = useRef(true);
  useEffect(() => {
    loadProducts(true);
  }, []);

  // Filter/Pagination/Search updates AFTER initial mount (with debounce)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const timer = setTimeout(() => {
      loadProducts(false);
    }, 250);
    return () => clearTimeout(timer);
  }, [categoryFilter, brandFilter, stockFilter, page, pageSize, search, loadProducts]);

  const loadData = () => {
    refetchCategories();
    refetchBrands();
    loadProducts(false);
  };

  // Reset form
  const resetForm = () => {
    setName("");
    setSku(`PRD-${Math.floor(1000 + Math.random() * 9000)}`);
    setBarcode("");
    setCategoryId(categories.length > 0 ? categories[0].id : 0);
    setBrandId(0);
    setBaseUnit("Piece");
    setCostPrice(0);
    setRetailPrice(0);
    setWholesalePrice(0);
    setMinPrice("");
    setTaxRate(0);
    setIsThirdSchedule(false);
    setPctCode("");
    setIsDigitalInvoiceProduct(false);
    setHsCode("");
    setFbrUom("");
    setFbrSaleType("Goods at Standard Rate (default)");
    setFbrTransTypeId(75);
    setFbrRateId(413);
    setFbrRateDesc("18%");
    setFbrSroScheduleNo("");
    setFbrSroId(null);
    setFbrSroItemSerialNo("");
    setFbrFixedNotifiedValue(0);
    setFbrFedPayable(0);
    setFbrExtraTax(0);
    setHasBatches(false);
    setReorderLevel(5);
    setDescription("");
    setImageUrl("");
    setImageFile(null);
    setImagePreview(null);
    setIsActive(true);
    setUomConversions([]);
    const defaultStocks: Record<number, number> = {};
    branches.forEach((b) => {
      defaultStocks[b.id] = 0;
    });
    setInitialStocks(defaultStocks);
    setFormErrors({});
    setActiveTab("general");
    setEditingProductId(null);
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Open Add Product
  const handleOpenAdd = () => {
    resetForm();
    setIsProductModalOpen(true);
  };

  // Open Edit Product
  const handleOpenEdit = async (item: ProductListItem) => {
    try {
      setLoading(true);
      const detail = await productService.getProduct(item.id);
      setEditingProductId(detail.id);
      setName(detail.name);
      setSku(detail.sku);
      setBarcode(detail.barcode || "");
      setCategoryId(detail.category_id);
      setBrandId(detail.brand_id || 0);
      setBaseUnit(detail.base_unit);
      setCostPrice(detail.cost_price);
      setRetailPrice(detail.retail_price);
      setWholesalePrice(detail.wholesale_price);
      setMinPrice(detail.min_price !== null && detail.min_price !== undefined ? detail.min_price : "");
      setTaxRate(detail.tax_rate);
      setIsThirdSchedule(detail.is_fbr_third_schedule);
      setPctCode(detail.pct_code || "");
      setIsDigitalInvoiceProduct(Boolean(detail.is_digital_invoice_product));
      setHsCode(detail.hs_code || "");
      setFbrUom(detail.fbr_uom || "");
      setFbrSaleType(detail.fbr_sale_type || "Goods at Standard Rate (default)");
      setFbrTransTypeId(detail.fbr_trans_type_id ?? 75);
      setFbrRateId(detail.fbr_rate_id ?? 413);
      setFbrRateDesc(detail.fbr_rate_desc || "18%");
      setFbrSroScheduleNo(detail.fbr_sro_schedule_no || "");
      setFbrSroId(detail.fbr_sro_id ?? null);
      setFbrSroItemSerialNo(detail.fbr_sro_item_serial_no || "");
      setFbrFixedNotifiedValue(detail.fbr_fixed_notified_value ?? 0);
      setFbrFedPayable(detail.fbr_fed_payable ?? 0);
      setFbrExtraTax(detail.fbr_extra_tax ?? 0);
      if (detail.is_digital_invoice_product && detail.hs_code) {
        loadUomsForHsCode(detail.hs_code, true);
      }
      if (detail.is_digital_invoice_product && hsCodesList.length <= 25) {
        branchService
          .getFbrReferenceData({ branchId: branches[0]?.id, reloadLive: true })
          .then((ref) => {
            if (ref.hs_codes?.length) setHsCodesList(ref.hs_codes);
            if (ref.uoms?.length) setFbrUomsList(ref.uoms);
          })
          .catch(() => {});
      }
      setHasBatches(detail.has_batches);
      setReorderLevel(detail.reorder_level);
      setDescription(detail.description || "");
      setImageUrl(detail.image_url || "");
      setImagePreview(detail.image_url || null);
      setImageFile(null);
      setIsActive(detail.is_active);
      setUomConversions(detail.uom_conversions || []);
      setFormErrors({});
      setActiveTab("general");
      setIsProductModalOpen(true);
    } catch (err: any) {
      toast.error(err?.detail || err?.message || "Failed to load product details");
    } finally {
      setLoading(false);
    }
  };

  // Open Product 360 Stock View
  const handleOpenDetail = async (productId: number) => {
    try {
      const detail = await productService.getProduct(productId);
      setDetailProduct(detail);
      setStockEditBranchId(null);
      setIsDetailOpen(true);
    } catch (err: any) {
      toast.error(err?.detail || err?.message || "Failed to fetch stock details");
    }
  };

  // Save Branch Physical Stock
  const handleSaveBranchStock = async (branchId: number) => {
    if (!detailProduct) return;
    try {
      setIsUpdatingStock(true);
      await productService.updateBranchStock(detailProduct.id, branchId, stockEditQty);
      toast.success("Stock quantity updated successfully!");
      // Reload detail
      const refreshed = await productService.getProduct(detailProduct.id);
      setDetailProduct(refreshed);
      setStockEditBranchId(null);
      await loadData();
    } catch (err: any) {
      toast.error(err?.detail || err?.message || "Failed to update stock");
    } finally {
      setIsUpdatingStock(false);
    }
  };

  // Auto Generate Barcode
  const handleGenerateBarcode = () => {
    const ean = `896${Math.floor(100000000 + Math.random() * 900000000)}`;
    setBarcode(ean);
  };

  // Add UOM Conversion Row
  const handleAddUomConversion = () => {
    setUomConversions((prev) => [
      ...prev,
      {
        unit_name: "Carton (24 Packs)",
        conversion_factor: 24,
        carton_barcode: "",
        carton_wholesale_price: Number(wholesalePrice) * 24,
        carton_retail_price: Number(retailPrice) * 24,
      },
    ]);
  };

  const handleRemoveUomConversion = (index: number) => {
    setUomConversions((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit Product Save
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!name.trim()) errors.name = "Product title is required";
    if (!sku.trim()) errors.sku = "Product SKU code is required";
    if (!categoryId || categoryId === 0) errors.category = "Category must be selected";
    if (isDigitalInvoiceProduct && !hsCode.trim()) {
      errors.hs_code = "HS Code is required when Digital Invoice Product is enabled";
    }
    if (isDigitalInvoiceProduct && !fbrUom.trim()) {
      errors.fbr_uom = "FBR Unit (UOM) is required when Digital Invoice Product is enabled";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setActiveTab("general");
      return;
    }

    try {
      setIsSubmitting(true);
      setFormErrors({});

      let finalImageUrl = imageUrl.trim() || null;

      if (editingProductId) {
        if (imageFile) {
          try {
            const formData = new FormData();
            formData.append("file", imageFile);
            formData.append("attachable_type", "Product");
            formData.append("attachable_id", String(editingProductId));
            formData.append("is_primary", "true");
            formData.append("title", name.trim());
            const att = await attachmentService.uploadAttachment(formData);
            finalImageUrl = att.file_path;
          } catch (uploadErr) {
            console.warn("Failed to upload product attachment:", uploadErr);
          }
        }

        const payload: ProductUpdatePayload = {
          name: name.trim(),
          sku: sku.trim().toUpperCase(),
          barcode: barcode.trim() || null,
          category_id: categoryId,
          brand_id: brandId === 0 ? null : brandId,
          base_unit: baseUnit.trim(),
          cost_price: Number(costPrice) || 0,
          retail_price: Number(retailPrice) || 0,
          wholesale_price: Number(wholesalePrice) || 0,
          min_price: minPrice !== "" ? Number(minPrice) : null,
          tax_rate: Number(taxRate) || 0,
          is_fbr_third_schedule: isThirdSchedule,
          pct_code: pctCode.trim() ? pctCode.replace(/\D/g, "").slice(0, 8) : null,
          is_digital_invoice_product: isDigitalInvoiceProduct,
          hs_code: hsCode.trim() || null,
          fbr_uom: fbrUom.trim() || null,
          fbr_sale_type: fbrSaleType.trim() || null,
          fbr_trans_type_id: fbrTransTypeId,
          fbr_rate_id: fbrRateId,
          fbr_rate_desc: fbrRateDesc.trim() || null,
          fbr_sro_schedule_no: fbrSroScheduleNo.trim() || null,
          fbr_sro_id: fbrSroId,
          fbr_sro_item_serial_no: fbrSroItemSerialNo.trim() || null,
          fbr_fixed_notified_value: Number(fbrFixedNotifiedValue) || 0,
          fbr_fed_payable: Number(fbrFedPayable) || 0,
          fbr_extra_tax: Number(fbrExtraTax) || 0,
          has_batches: hasBatches,
          reorder_level: Number(reorderLevel) || 0,
          image_url: finalImageUrl,
          description: description.trim() || null,
          is_active: isActive,
          uom_conversions: uomConversions,
        };
        await productService.updateProduct(editingProductId, payload);
        toast.success(`Product "${name}" updated successfully!`);
      } else {
        const initialStockArray = Object.entries(initialStocks).map(([bId, qty]) => ({
          branch_id: Number(bId),
          quantity: Number(qty) || 0,
          reorder_point: reorderLevel,
        }));

        const payload: ProductCreatePayload = {
          name: name.trim(),
          sku: sku.trim().toUpperCase(),
          barcode: barcode.trim() || null,
          category_id: categoryId,
          brand_id: brandId === 0 ? null : brandId,
          base_unit: baseUnit.trim(),
          cost_price: Number(costPrice) || 0,
          retail_price: Number(retailPrice) || 0,
          wholesale_price: Number(wholesalePrice) || 0,
          min_price: minPrice !== "" ? Number(minPrice) : null,
          tax_rate: Number(taxRate) || 0,
          is_fbr_third_schedule: isThirdSchedule,
          pct_code: pctCode.trim() ? pctCode.replace(/\D/g, "").slice(0, 8) : null,
          is_digital_invoice_product: isDigitalInvoiceProduct,
          hs_code: hsCode.trim() || null,
          fbr_uom: fbrUom.trim() || null,
          fbr_sale_type: fbrSaleType.trim() || null,
          fbr_trans_type_id: fbrTransTypeId,
          fbr_rate_id: fbrRateId,
          fbr_rate_desc: fbrRateDesc.trim() || null,
          fbr_sro_schedule_no: fbrSroScheduleNo.trim() || null,
          fbr_sro_id: fbrSroId,
          fbr_sro_item_serial_no: fbrSroItemSerialNo.trim() || null,
          fbr_fixed_notified_value: Number(fbrFixedNotifiedValue) || 0,
          fbr_fed_payable: Number(fbrFedPayable) || 0,
          fbr_extra_tax: Number(fbrExtraTax) || 0,
          has_batches: hasBatches,
          reorder_level: Number(reorderLevel) || 0,
          image_url: finalImageUrl,
          description: description.trim() || null,
          is_active: isActive,
          uom_conversions: uomConversions,
          initial_stocks: initialStockArray,
        };
        const created = await productService.createProduct(payload);

        // Upload polymorphic attachment if file was picked
        if (imageFile && created?.id) {
          try {
            const formData = new FormData();
            formData.append("file", imageFile);
            formData.append("attachable_type", "Product");
            formData.append("attachable_id", String(created.id));
            formData.append("is_primary", "true");
            formData.append("title", name.trim());
            const att = await attachmentService.uploadAttachment(formData);
            await productService.updateProduct(created.id, { image_url: att.file_path });
          } catch (uploadErr) {
            console.warn("Failed to upload product attachment:", uploadErr);
          }
        }

        toast.success(`Product "${name}" added to catalogue!`);
      }

      setIsProductModalOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error(err?.detail || err?.message || "Failed to save product");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Product
  const handleDeleteProduct = async () => {
    if (!deletingProduct) return;
    try {
      setIsDeletingProduct(true);
      await productService.deleteProduct(deletingProduct.id);
      toast.success(`Product "${deletingProduct.name}" removed from catalogue.`);
      setDeletingProduct(null);
      await loadData();
    } catch (err: any) {
      toast.error(err?.detail || err?.message || "Failed to delete product");
    } finally {
      setIsDeletingProduct(false);
    }
  };

  // Create Quick Category
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim()) {
      toast.error("Category name is required");
      return;
    }
    try {
      setIsSavingQuickCategory(true);
      const code = categoryCode.trim() || `CAT-${categoryName.slice(0, 3).toUpperCase()}`;
      const newCat = await productService.createCategory({
        name: categoryName.trim(),
        code: code.toUpperCase(),
        parent_id: categoryParentId === 0 ? null : categoryParentId,
        description: categoryDesc.trim() || null,
        is_active: true,
      });
      toast.success(`Category "${newCat.name}" created!`);
      setCategoryId(newCat.id);
      setIsCategoryModalOpen(false);
      setCategoryName("");
      setCategoryCode("");
      setCategoryDesc("");
      setCategoryParentId(0);
    } catch (err: any) {
      toast.error(err?.detail || err?.message || "Failed to create category");
    } finally {
      setIsSavingQuickCategory(false);
    }
  };

  // Create Quick Brand
  const handleCreateBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalCatId = brandCategoryId || categoryId;
    if (!finalCatId) {
      toast.error("Please select a category first");
      return;
    }
    if (!brandName.trim()) {
      toast.error("Brand name is required");
      return;
    }
    try {
      setIsSavingQuickBrand(true);
      const code = brandCode.trim() || `BRD-${brandName.slice(0, 3).toUpperCase()}`;
      const newBrand = await productService.createBrand({
        name: brandName.trim(),
        code: code.toUpperCase(),
        category_id: finalCatId,
        origin: brandOrigin.trim() || "Pakistan",
        is_active: true,
      });
      toast.success(`Brand "${newBrand.name}" created!`);
      if (!categoryId) {
        setCategoryId(finalCatId);
      }
      setBrandId(newBrand.id);
      setIsBrandModalOpen(false);
      setBrandName("");
      setBrandCode("");
    } catch (err: any) {
      toast.error(err?.detail || err?.message || "Failed to create brand");
    } finally {
      setIsSavingQuickBrand(false);
    }
  };

  // Calculated margin preview
  const costNum = Number(costPrice) || 0;
  const retailNum = Number(retailPrice) || 0;
  const marginPct =
    costNum > 0 && retailNum > costNum
      ? Math.round(((retailNum - costNum) / retailNum) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <PageHeader
            title="Products & Catalogue"
            description="Manage your master item catalogue, categories, brands, barcode scanning, and multi-UOM packaging."
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="gap-2"
          >
            <IconRefresh className={cn("h-4 w-4", loading && "animate-spin")} />
            Refresh
          </Button>

          {canCreateProduct && (
            <Button onClick={handleOpenAdd} className="gap-2 font-medium shadow-sm">
              <IconPlus className="h-4 w-4" />
              Add Product
            </Button>
          )}
        </div>
      </div>

      {/* 4 Metric Summary Cards (Product Catalogue Focused) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Products */}
        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Total Products
              </span>
              <div className="text-2xl font-bold tracking-tight text-foreground">
                {stats.total_products.toLocaleString()}
              </div>
              <p className="text-[11px] text-muted-foreground">Master catalogue items</p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 flex items-center justify-center">
              <IconBox className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        {/* Active Catalogue Products */}
        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-[#2CA01C] uppercase tracking-wider">
                Active Products
              </span>
              <div className="text-2xl font-bold tracking-tight text-[#2CA01C]">
                {(products.filter((p) => p.is_active !== false).length || stats.total_products).toLocaleString()}
              </div>
              <p className="text-[11px] text-muted-foreground">Enabled for procurement &amp; POS</p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-[#2CA01C]/10 text-[#2CA01C] flex items-center justify-center">
              <IconCheck className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        {/* Product Categories */}
        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Product Categories
              </span>
              <div className="text-2xl font-bold tracking-tight text-foreground">
                {categories.length.toLocaleString()}
              </div>
              <p className="text-[11px] text-muted-foreground">Organized catalogue groups</p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 flex items-center justify-center">
              <IconTag className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        {/* Registered Brands */}
        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Registered Brands
              </span>
              <div className="text-2xl font-bold tracking-tight text-foreground">
                {brands.length.toLocaleString()}
              </div>
              <p className="text-[11px] text-muted-foreground">Linked brands &amp; principals</p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 flex items-center justify-center">
              <IconBuildingFactory2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      {initialLoading ? (
        <Card className="p-12 text-center">
          <div className="flex flex-col items-center justify-center gap-3">
            <IconRefresh className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Loading products catalogue...</p>
          </div>
        </Card>
      ) : viewMode === "table" ? (
        /* TABLE VIEW */
        <Card className="shadow-sm border-border/70 overflow-hidden relative">
          <div className="p-3.5 border-b bg-card/60 flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-72 md:w-80">
                <IconSearch className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search product, SKU, barcode..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 h-9 text-xs"
                />
              </div>

              {/* Category Filter */}
              <Select
                value={categoryFilter}
                onValueChange={(val) => {
                  setCategoryFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-40 h-9 text-xs">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Brand Filter */}
              <Select
                value={brandFilter}
                onValueChange={(val) => {
                  setBrandFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-36 h-9 text-xs">
                  <SelectValue placeholder="All Brands" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Brands</SelectItem>
                  {brands.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground font-medium">
                {totalProducts} Products Found
              </span>
              <div className="flex items-center gap-1 border rounded-md p-0.5 bg-muted/30">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setViewMode("table")}
                  className="h-7 px-2.5"
                  title="Table View"
                >
                  <IconLayoutList className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  className="h-7 px-2.5"
                  title="Grid Cards View"
                >
                  <IconLayoutGrid className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          <div className={`transition-opacity duration-150 ${isFetching ? "opacity-60 pointer-events-none" : "opacity-100"}`}>
            <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="w-[280px]">Product / Item</TableHead>
                <TableHead>SKU / Code</TableHead>
                <TableHead>Barcode</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead className="text-center">Base Unit (UOM)</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-44 text-center">
                    <div className="flex flex-col items-center justify-center gap-2.5 text-muted-foreground py-8">
                      <div className="h-11 w-11 rounded-full bg-muted flex items-center justify-center">
                        <IconBox className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <p className="font-semibold text-sm">No Products Found</p>
                      <p className="text-xs text-muted-foreground max-w-sm">
                        {search || categoryFilter !== "all" || brandFilter !== "all"
                          ? "No products match your active search filters. Try clearing or adjusting filters."
                          : "Your item catalogue is empty. Add your first wholesale or retail product."}
                      </p>
                      {search || categoryFilter !== "all" || brandFilter !== "all" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs gap-1.5 mt-1"
                          onClick={() => {
                            setSearch("");
                            setCategoryFilter("all");
                            setBrandFilter("all");
                            setStockFilter("all");
                            setPage(1);
                          }}
                        >
                          Clear Filters
                        </Button>
                      ) : (
                        <Button size="sm" onClick={handleOpenAdd} className="h-8 text-xs gap-1.5 mt-1">
                          <IconPlus className="h-3.5 w-3.5" />
                          Add Product
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                products.map((p) => {
                return (
                  <TableRow key={p.id} className="hover:bg-muted/30">
                    {/* Product Image & Name */}
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="h-10 w-10 shrink-0 rounded-lg bg-muted/40 overflow-hidden flex items-center justify-center border">
                          <img
                            src={p.image_url || DEFAULT_PRODUCT_IMAGE}
                            alt={p.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.currentTarget;
                              if (!target.src.endsWith(DEFAULT_PRODUCT_IMAGE)) {
                                target.onerror = null;
                                target.src = DEFAULT_PRODUCT_IMAGE;
                              }
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-foreground truncate max-w-[220px]">
                            {p.name}
                          </div>
                          {(p.is_digital_invoice_product || p.pct_code || p.hs_code) && (
                            <div className="flex flex-wrap items-center gap-1 mt-0.5">
                              {p.is_digital_invoice_product && (
                                <span className="inline-flex items-center rounded bg-[#2CA01C]/10 px-1.5 py-0 text-[10px] font-semibold text-[#1F7A14]">
                                  FBR DI {p.hs_code ? `• ${p.hs_code}` : ""}
                                </span>
                              )}
                              {p.pct_code && (
                                <span className="inline-flex items-center rounded bg-muted px-1.5 py-0 text-[10px] font-mono text-muted-foreground">
                                  PCT: {p.pct_code}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* SKU */}
                    <TableCell>
                      <span className="bg-muted px-2 py-0.5 rounded uppercase font-mono font-semibold text-xs text-foreground border">
                        {p.sku}
                      </span>
                    </TableCell>

                    {/* Barcode */}
                    <TableCell>
                      {p.barcode ? (
                        <span className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground">
                          <IconBarcode className="h-3.5 w-3.5" />
                          {p.barcode}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>

                    {/* Category */}
                    <TableCell>
                      <Badge variant="outline" className="text-[11px] font-medium bg-muted/40">
                        {p.category_name}
                      </Badge>
                    </TableCell>

                    {/* Brand */}
                    <TableCell>
                      {p.brand_name ? (
                        <div className="text-foreground text-xs flex items-center gap-1 font-medium">
                          <IconBuildingFactory2 className="h-3.5 w-3.5 text-muted-foreground" />
                          {p.brand_name}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>

                    {/* Base Unit (UOM) */}
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="text-xs font-mono font-medium">
                        {p.base_unit || "Piece"}
                      </Badge>
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <IconDotsVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem
                            onClick={() => handleOpenDetail(p.id)}
                            className="text-xs gap-2"
                          >
                            <IconEye className="h-4 w-4 text-primary" />
                            View Product Details
                          </DropdownMenuItem>
                          {canEditProduct && (
                            <DropdownMenuItem
                              onClick={() => handleOpenEdit(p)}
                              className="text-xs gap-2"
                            >
                              <IconEdit className="h-4 w-4" />
                              Edit Product
                            </DropdownMenuItem>
                          )}
                          {canDeleteProduct && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeletingProduct(p)}
                                className="text-xs gap-2 text-destructive focus:text-destructive"
                              >
                                <IconTrash className="h-4 w-4" />
                                Delete Product
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              }))}
            </TableBody>
            </Table>
          </div>
          <DataTablePagination
            page={page}
            pageSize={pageSize}
            total={totalProducts}
            isLoading={isFetching}
            onPageChange={setPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setPage(1);
            }}
          />
        </Card>
      ) : (
        /* GRID CARDS VIEW */
        <div className="space-y-4">
          <Card className="border border-border/70 overflow-hidden shadow-sm">
            <div className="p-3.5 bg-card/60 flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative w-72 md:w-80">
                  <IconSearch className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search product, SKU, barcode..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 h-9 text-xs"
                  />
                </div>

                {/* Category Filter */}
                <Select
                  value={categoryFilter}
                  onValueChange={(val) => {
                    setCategoryFilter(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-40 h-9 text-xs">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Brand Filter */}
                <Select
                  value={brandFilter}
                  onValueChange={(val) => {
                    setBrandFilter(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-36 h-9 text-xs">
                    <SelectValue placeholder="All Brands" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Brands</SelectItem>
                    {brands.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground font-medium">
                  {totalProducts} Products Found
                </span>
                <div className="flex items-center gap-1 border rounded-md p-0.5 bg-muted/30">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setViewMode("table")}
                    className="h-7 px-2.5"
                    title="Table View"
                  >
                    <IconLayoutList className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setViewMode("grid")}
                    className="h-7 px-2.5"
                    title="Grid Cards View"
                  >
                    <IconLayoutGrid className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 transition-opacity duration-150 ${isFetching ? "opacity-60 pointer-events-none" : "opacity-100"}`}>
            {products.length === 0 ? (
              <div className="col-span-full py-16 text-center text-muted-foreground border rounded-xl border-dashed">
                <div className="h-11 w-11 rounded-full bg-muted flex items-center justify-center mx-auto mb-2.5">
                  <IconBox className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="font-semibold text-sm">No Products Found</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                  {search || categoryFilter !== "all" || brandFilter !== "all" || stockFilter !== "all"
                    ? "No products match your active search filters. Try clearing filters."
                    : "Your item catalogue is empty."}
                </p>
                {(search || categoryFilter !== "all" || brandFilter !== "all" || stockFilter !== "all") && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs mt-3 gap-1.5"
                    onClick={() => {
                      setSearch("");
                      setCategoryFilter("all");
                      setBrandFilter("all");
                      setStockFilter("all");
                      setPage(1);
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
            ) : (
              products.map((p) => {
            return (
              <Card
                key={p.id}
                className="relative overflow-hidden transition-all duration-200 hover:shadow-md border border-border/70"
              >
                <CardHeader className="pb-3 pt-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div className="h-10 w-10 shrink-0 rounded-lg bg-muted/40 flex items-center justify-center border overflow-hidden">
                        <img
                          src={p.image_url || DEFAULT_PRODUCT_IMAGE}
                          alt={p.name}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (!target.src.endsWith(DEFAULT_PRODUCT_IMAGE)) {
                              target.onerror = null;
                              target.src = DEFAULT_PRODUCT_IMAGE;
                            }
                          }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <CardTitle className="text-base font-bold truncate">
                          {p.name}
                        </CardTitle>
                        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                          <span className="text-[11px] font-mono font-semibold uppercase text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                            {p.sku}
                          </span>
                          <Badge variant="outline" className="text-[10px] py-0 h-4">
                            {p.category_name}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px] font-semibold shrink-0",
                        p.is_active !== false
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                          : "bg-muted text-muted-foreground border-border"
                      )}
                    >
                      {p.is_active !== false ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 pb-4 text-xs">
                  {/* Base Unit & Brand Info */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-muted-foreground">Base Unit (UOM):</span>
                    <Badge variant="secondary" className="text-xs font-mono font-semibold">
                      {p.base_unit || "Piece"}
                    </Badge>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="text-[11px] text-muted-foreground font-mono flex items-center gap-1">
                      {p.barcode ? (
                        <>
                          <IconBarcode className="h-3.5 w-3.5" />
                          {p.barcode}
                        </>
                      ) : (
                        <span className="italic">No barcode</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {canEditProduct && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEdit(p)}
                          className="h-7 w-7 p-0"
                        >
                          <IconEdit className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {canDeleteProduct && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingProduct(p)}
                          className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                        >
                          <IconTrash className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          }))}
        </div>
        <Card className="border border-border/70 overflow-hidden shadow-sm">
          <DataTablePagination
            page={page}
            pageSize={pageSize}
            total={totalProducts}
            isLoading={isFetching}
            onPageChange={setPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setPage(1);
            }}
          />
        </Card>
      </div>
    )}

      {/* CREATE & EDIT PRODUCT MODAL (MULTI-TAB) */}
      <Dialog open={isProductModalOpen} onOpenChange={setIsProductModalOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <IconBox className="h-5 w-5 text-primary" />
              {editingProductId ? "Edit Product Catalogue Item" : "Add New Product to Catalogue"}
            </DialogTitle>
            <DialogDescription>
              Configure product details, multi-tier pricing, wholesale packaging conversions, and stock thresholds.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveProduct} className="space-y-4">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid grid-cols-2 sm:grid-cols-4 w-full">
                <TabsTrigger value="general">
                  1. General Info
                </TabsTrigger>
                <TabsTrigger value="pricing">
                  2. Pricing & Taxes
                </TabsTrigger>
                <TabsTrigger value="uom">
                  3. Multi-UOM
                </TabsTrigger>
                <TabsTrigger value="stock">
                  4. Branch Stock
                </TabsTrigger>
              </TabsList>

              {/* TAB 1: GENERAL INFO */}
              <TabsContent value="general" className="space-y-3 pt-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Name */}
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="prod_name">
                      Product Full Title <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="prod_name"
                      placeholder="e.g. Nestle MilkPak 1 Litre"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    {formErrors.name && (
                      <p className="text-xs text-destructive">{formErrors.name}</p>
                    )}
                  </div>

                  {/* SKU */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="prod_sku">
                        SKU Code <span className="text-destructive">*</span>
                      </Label>
                      <button
                        type="button"
                        onClick={() => setSku(`PRD-${Math.floor(1000 + Math.random() * 9000)}`)}
                        className="text-[11px] text-primary hover:underline"
                      >
                        Auto-generate
                      </button>
                    </div>
                    <Input
                      id="prod_sku"
                      placeholder="e.g. MPK-1L"
                      value={sku}
                      onChange={(e) => setSku(e.target.value.toUpperCase())}
                      className="font-mono uppercase"
                    />
                    {formErrors.sku && (
                      <p className="text-xs text-destructive">{formErrors.sku}</p>
                    )}
                  </div>

                  {/* Barcode */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="prod_barcode">
                        Primary Barcode (EAN/UPC) <span className="text-muted-foreground font-normal">(Optional)</span>
                      </Label>
                      <button
                        type="button"
                        onClick={handleGenerateBarcode}
                        className="text-[11px] text-primary hover:underline"
                      >
                        Generate EAN-13
                      </button>
                    </div>
                    <div className="relative">
                      <Input
                        id="prod_barcode"
                        placeholder="Scan or enter barcode"
                        value={barcode}
                        onChange={(e) => setBarcode(e.target.value)}
                        className="font-mono pl-8"
                      />
                      <IconBarcode className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>

                  {/* Category with Quick Add */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="prod_category">
                        Category <span className="text-destructive">*</span>
                      </Label>
                      <button
                        type="button"
                        onClick={() => setIsCategoryModalOpen(true)}
                        className="text-[11px] text-primary hover:underline"
                      >
                        + Quick Add
                      </button>
                    </div>
                    <Select
                      value={categoryId ? String(categoryId) : "0"}
                      onValueChange={(val) => {
                        const newCatId = Number(val);
                        setCategoryId(newCatId);
                        if (brandId) {
                          const currentBrand = brands.find((b) => b.id === brandId);
                          if (currentBrand?.category_id && currentBrand.category_id !== newCatId) {
                            setBrandId(0);
                          }
                        }
                      }}
                    >
                      <SelectTrigger id="prod_category">
                        <SelectValue placeholder="Choose One" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0" className="text-muted-foreground">
                          Choose One
                        </SelectItem>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {formErrors.category && (
                      <p className="text-xs text-destructive">{formErrors.category}</p>
                    )}
                  </div>

                  {/* Brand with Quick Add */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="prod_brand">
                        Brand / Principal <span className="text-muted-foreground font-normal">(Optional)</span>
                      </Label>
                      <button
                        type="button"
                        onClick={() => {
                          setBrandCategoryId(categoryId || 0);
                          setIsBrandModalOpen(true);
                        }}
                        className="text-[11px] text-primary hover:underline"
                      >
                        + Quick Add
                      </button>
                    </div>
                    <Select
                      value={brandId ? String(brandId) : "0"}
                      onValueChange={(val) => setBrandId(Number(val))}
                    >
                      <SelectTrigger id="prod_brand">
                        <SelectValue placeholder="Choose One" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0" className="text-muted-foreground">
                          Choose One (None / Generic)
                        </SelectItem>
                        {brands
                          .filter((b) => !categoryId || !b.category_id || b.category_id === categoryId)
                          .map((b) => (
                            <SelectItem key={b.id} value={String(b.id)}>
                              {b.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Base Unit of Measure */}
                  <div className="space-y-1.5">
                    <Label htmlFor="prod_uom">
                      Base Unit (UOM) <span className="text-destructive">*</span>
                    </Label>
                    <Select value={baseUnit || "none"} onValueChange={(val) => setBaseUnit(val === "none" ? "" : val)}>
                      <SelectTrigger id="prod_uom">
                        <SelectValue placeholder="Choose One" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none" className="text-muted-foreground">Choose One</SelectItem>
                        <SelectItem value="Piece">Piece (Pcs)</SelectItem>
                        <SelectItem value="Packet">Packet (Pkt)</SelectItem>
                        <SelectItem value="Kilogram">Kilogram (Kg)</SelectItem>
                        <SelectItem value="Gram">Gram (g)</SelectItem>
                        <SelectItem value="Litre">Litre (Ltr)</SelectItem>
                        <SelectItem value="Meter">Meter (m)</SelectItem>
                        <SelectItem value="Box">Box</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Active Toggle */}
                  <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
                    <div className="space-y-0.5">
                      <Label htmlFor="is_active" className="cursor-pointer font-medium text-xs">
                        Item Status
                      </Label>
                      <p className="text-[11px] text-muted-foreground">
                        Enable or disable for POS counter sales
                      </p>
                    </div>
                    <Switch
                      id="is_active"
                      checked={isActive}
                      onCheckedChange={setIsActive}
                    />
                  </div>

                  {/* FBR POS PCT Code & Digital Invoicing Section (Right inside 1. General Info) */}
                  <div className="sm:col-span-2 rounded-xl border border-[#2CA01C]/25 bg-[#2CA01C]/[0.03] p-3.5 space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                      {/* Is Digital Invoice Product Checkbox/Switch */}
                      <div className="flex items-center justify-between rounded-lg border bg-background p-3">
                        <div className="space-y-0.5 pr-2">
                          <Label htmlFor="fbr_di_product_gen" className="cursor-pointer font-semibold text-xs">
                            Is Digital Invoice Product
                          </Label>
                          <p className="text-[11px] text-muted-foreground">
                            Enable FBR PRAL Digital Invoicing (HS Code &amp; UOM)
                          </p>
                        </div>
                        <Switch
                          id="fbr_di_product_gen"
                          checked={isDigitalInvoiceProduct}
                          onCheckedChange={async (checked) => {
                            setIsDigitalInvoiceProduct(checked);
                            if (checked && hsCodesList.length <= 25) {
                              setReloadingHsCodes(true);
                              try {
                                const ref = await branchService.getFbrReferenceData({
                                  branchId: branches[0]?.id,
                                  reloadLive: true,
                                });
                                if (ref.hs_codes?.length) setHsCodesList(ref.hs_codes);
                                if (ref.uoms?.length) setFbrUomsList(ref.uoms);
                              } catch {
                                // Default reference list already loaded
                              } finally {
                                setReloadingHsCodes(false);
                              }
                            }
                          }}
                        />
                      </div>

                      {/* FBR POS PCT Code (8-Digit without dot) */}
                      <div className="space-y-1.5">
                        <Label htmlFor="pos_pct_code" className="text-xs font-semibold">
                          FBR POS PCT Code (8-Digit){" "}
                          <span className="text-muted-foreground font-normal">(For POS IMS)</span>
                        </Label>
                        <Input
                          id="pos_pct_code"
                          placeholder="e.g. 03047400 (8 digits without dot)"
                          value={pctCode}
                          onChange={(e) => setPctCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
                          className="font-mono text-xs bg-background"
                        />
                        <p className="text-[10.5px] text-muted-foreground">
                          Used when printing FBR Tier-1 POS counter receipts
                        </p>
                      </div>
                    </div>

                    {/* Digital Invoicing HS Code (Full Width) + UOM Row — ONLY shown when Is Digital Invoice Product is ON */}
                    {isDigitalInvoiceProduct && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-border/60 animate-in fade-in-50 duration-200">
                        <div className="sm:col-span-2 space-y-1.5 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <Label htmlFor="hs_code_gen" className="text-xs font-semibold">
                              HS Code <span className="text-destructive">*</span>
                            </Label>
                            <button
                              type="button"
                              disabled={reloadingHsCodes}
                              onClick={async () => {
                                setReloadingHsCodes(true);
                                try {
                                  const ref = await branchService.getFbrReferenceData({
                                    branchId: branches[0]?.id,
                                    reloadLive: true,
                                  });
                                  if (ref.hs_codes?.length) setHsCodesList(ref.hs_codes);
                                  if (ref.uoms?.length) setFbrUomsList(ref.uoms);
                                  toast.success(
                                    ref.source === "fbr_live"
                                      ? `Reloaded ${ref.hs_codes.length.toLocaleString()} live FBR HS codes`
                                      : `Loaded ${ref.hs_codes.length} FBR HS codes`
                                  );
                                } catch {
                                  toast.error("Failed to reload FBR HS codes");
                                } finally {
                                  setReloadingHsCodes(false);
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded bg-[#2CA01C] px-2 py-0.5 text-[10.5px] font-semibold text-white hover:bg-[#248417] transition-colors"
                            >
                              <IconRefresh className={cn("h-3 w-3", reloadingHsCodes && "animate-spin")} />
                              Reload
                            </button>
                          </div>

                          <FbrHsCodePicker
                            value={hsCode}
                            options={hsCodesList}
                            loading={reloadingHsCodes}
                            onChange={(val) => {
                              setHsCode(val);
                              const digits = val.replace(/\D/g, "").slice(0, 8);
                              setPctCode(digits);
                              if (formErrors.hs_code) {
                                setFormErrors((prev) => ({ ...prev, hs_code: "" }));
                              }
                              loadUomsForHsCode(val, false);
                            }}
                          />
                          {formErrors.hs_code && (
                            <p className="text-[11px] text-destructive font-medium">{formErrors.hs_code}</p>
                          )}
                        </div>

                        <div className="sm:col-span-2 space-y-1.5 min-w-0">
                          <Label htmlFor="fbr_uom_gen" className="text-xs font-semibold">
                            Digital Invoice Unit (UOM) <span className="text-destructive">*</span>
                          </Label>
                          <div className="relative">
                            <Select
                              value={fbrUom || "__none__"}
                              disabled={loadingHsUoms}
                              onValueChange={(v) => {
                                setFbrUom(v === "__none__" ? "" : v);
                                if (formErrors.fbr_uom) {
                                  setFormErrors((prev) => ({ ...prev, fbr_uom: "" }));
                                }
                              }}
                            >
                              <SelectTrigger id="fbr_uom_gen" className="w-full text-xs bg-background disabled:opacity-60">
                                <span className="flex items-center gap-2 truncate">
                                  {loadingHsUoms && <IconLoader2 className="h-3.5 w-3.5 animate-spin text-[#2CA01C] shrink-0" />}
                                  <SelectValue placeholder={loadingHsUoms ? "Loading UOM..." : "Select UOM"} />
                                </span>
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="__none__" className="text-muted-foreground">
                                  Select UOM
                                </SelectItem>
                                {fbrUomsList.map((u) => (
                                  <SelectItem key={u} value={u}>
                                    {u}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          {formErrors.fbr_uom && (
                            <p className="text-[11px] text-destructive font-medium">{formErrors.fbr_uom}</p>
                          )}
                        </div>

                        {/* Cascading Sale Type (API 5.5) -> Sales Tax Rate (API 5.8) */}
                        <div className="space-y-1.5 min-w-0">
                          <Label className="text-xs font-semibold">Sale Type</Label>
                          <Select
                            value={fbrSaleType || "Goods at standard rate (default)"}
                            disabled={loadingSaleTypes}
                            onOpenChange={async (isOpen) => {
                              if (isOpen && fbrSaleTypesList.length <= 10) {
                                setLoadingSaleTypes(true);
                                try {
                                  const res = await branchService.getFbrTransTypes(branches[0]?.id);
                                  if (res.items?.length) setFbrSaleTypesList(res.items);
                                } catch {
                                  // keep fallback
                                } finally {
                                  setLoadingSaleTypes(false);
                                }
                              }
                            }}
                            onValueChange={async (val) => {
                              setFbrSaleType(val);
                              const matched = fbrSaleTypesList.find((t) => t.description === val);
                              const tid = matched?.id ?? 75;
                              setFbrTransTypeId(tid);
                              setLoadingRates(true);
                              setLoadingSroSchedules(true);
                              setFbrSroScheduleNo("");
                              setFbrSroId(null);
                              setFbrSroItemSerialNo("");
                              setFbrSroItemsList([]);
                              try {
                                const rRes = await branchService.getFbrRates({
                                  transTypeId: tid,
                                  branchId: branches[0]?.id,
                                });
                                if (rRes.items?.length) {
                                  setFbrRatesList(rRes.items);
                                  const first = rRes.items[0];
                                  setFbrRateId(first.rate_id);
                                  setFbrRateDesc(first.rate_desc);
                                  if (typeof first.rate_value === "number") {
                                    setTaxRate(first.rate_value);
                                  }
                                  try {
                                    const sRes = await branchService.getFbrSroSchedules({
                                      rateId: first.rate_id,
                                      branchId: branches[0]?.id,
                                    });
                                    setFbrSroList(sRes.items || []);
                                  } catch {
                                    setFbrSroList([]);
                                  }
                                }
                              } catch {
                                // keep fallback rates
                              } finally {
                                setLoadingRates(false);
                                setLoadingSroSchedules(false);
                              }
                            }}
                          >
                            <SelectTrigger className="w-full text-xs bg-background disabled:opacity-60">
                              <span className="flex items-center gap-2 truncate">
                                {loadingSaleTypes && <IconLoader2 className="h-3.5 w-3.5 animate-spin text-[#2CA01C] shrink-0" />}
                                <SelectValue />
                              </span>
                            </SelectTrigger>
                            <SelectContent className="max-h-60">
                              {fbrSaleTypesList.map((st) => (
                                <SelectItem key={st.id} value={st.description} className="text-xs">
                                  {st.description}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5 min-w-0">
                          <Label className="text-xs font-semibold">Sales Tax Rate (FBR)</Label>
                          <Select
                            value={fbrRateDesc || "18%"}
                            disabled={loadingRates}
                            onValueChange={async (val) => {
                              setFbrRateDesc(val);
                              const matched = fbrRatesList.find((r) => r.rate_desc === val);
                              if (matched) {
                                setFbrRateId(matched.rate_id);
                                const num =
                                  typeof matched.rate_value === "number"
                                    ? matched.rate_value
                                    : parseFloat(val.replace("%", "")) || 0;
                                setTaxRate(num);
                                setLoadingSroSchedules(true);
                                setFbrSroScheduleNo("");
                                setFbrSroId(null);
                                setFbrSroItemSerialNo("");
                                setFbrSroItemsList([]);
                                try {
                                  const sRes = await branchService.getFbrSroSchedules({
                                    rateId: matched.rate_id,
                                    branchId: branches[0]?.id,
                                  });
                                  setFbrSroList(sRes.items || []);
                                } catch {
                                  setFbrSroList([]);
                                } finally {
                                  setLoadingSroSchedules(false);
                                }
                              }
                            }}
                          >
                            <SelectTrigger className="w-full text-xs bg-background disabled:opacity-60">
                              <span className="flex items-center gap-2 truncate">
                                {loadingRates && <IconLoader2 className="h-3.5 w-3.5 animate-spin text-[#2CA01C] shrink-0" />}
                                <SelectValue />
                              </span>
                            </SelectTrigger>
                            <SelectContent>
                              {fbrRatesList.map((r) => (
                                <SelectItem key={`${r.rate_id}-${r.rate_desc}`} value={r.rate_desc} className="text-xs">
                                  {r.rate_desc}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* SRO Schedule Number (API 5.7) -> SRO Item Serial (API 5.10) */}
                        <div className="space-y-1.5 min-w-0">
                          <Label className="text-xs font-semibold">SRO Schedule Number</Label>
                          <Select
                            value={fbrSroScheduleNo || "__none__"}
                            disabled={loadingSroSchedules}
                            onOpenChange={async (isOpen) => {
                              if (isOpen && fbrSroList.length === 0 && fbrRateId) {
                                setLoadingSroSchedules(true);
                                try {
                                  const sRes = await branchService.getFbrSroSchedules({
                                    rateId: fbrRateId,
                                    branchId: branches[0]?.id,
                                  });
                                  setFbrSroList(sRes.items || []);
                                } catch {
                                  // ignore
                                } finally {
                                  setLoadingSroSchedules(false);
                                }
                              }
                            }}
                            onValueChange={async (val) => {
                              if (val === "__none__") {
                                setFbrSroScheduleNo("");
                                setFbrSroId(null);
                                setFbrSroItemsList([]);
                                setFbrSroItemSerialNo("");
                                return;
                              }
                              setFbrSroScheduleNo(val);
                              const matched = fbrSroList.find((s) => s.sro_desc === val);
                              if (matched) {
                                setFbrSroId(matched.sro_id);
                                setLoadingSroItems(true);
                                setFbrSroItemSerialNo("");
                                try {
                                  const itRes = await branchService.getFbrSroItems({
                                    sroId: matched.sro_id,
                                    branchId: branches[0]?.id,
                                  });
                                  setFbrSroItemsList(itRes.items || []);
                                } catch {
                                  setFbrSroItemsList([]);
                                } finally {
                                  setLoadingSroItems(false);
                                }
                              }
                            }}
                          >
                            <SelectTrigger className="w-full text-xs bg-background disabled:opacity-60">
                              <span className="flex items-center gap-2 truncate">
                                {loadingSroSchedules && <IconLoader2 className="h-3.5 w-3.5 animate-spin text-[#2CA01C] shrink-0" />}
                                <SelectValue placeholder="Optional SRO Schedule" />
                              </span>
                            </SelectTrigger>
                            <SelectContent className="max-h-60">
                              <SelectItem value="__none__" className="text-xs text-muted-foreground">
                                None / Not Applicable
                              </SelectItem>
                              {fbrSroList.map((s) => (
                                <SelectItem key={s.sro_id} value={s.sro_desc} className="text-xs">
                                  {s.sro_desc}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5 min-w-0">
                          <Label className="text-xs font-semibold">SRO Item Serial Number</Label>
                          {loadingSroItems || fbrSroItemsList.length > 0 ? (
                            <Select
                              value={fbrSroItemSerialNo || "__none__"}
                              disabled={loadingSroItems}
                              onValueChange={(v) => setFbrSroItemSerialNo(v === "__none__" ? "" : v)}
                            >
                              <SelectTrigger className="w-full text-xs bg-background disabled:opacity-60">
                                <span className="flex items-center gap-2 truncate">
                                  {loadingSroItems && <IconLoader2 className="h-3.5 w-3.5 animate-spin text-[#2CA01C] shrink-0" />}
                                  <SelectValue placeholder={loadingSroItems ? "Loading SRO Items..." : "Select SRO Item Serial"} />
                                </span>
                              </SelectTrigger>
                              <SelectContent className="max-h-60">
                                <SelectItem value="__none__" className="text-xs text-muted-foreground">
                                  None
                                </SelectItem>
                                {fbrSroItemsList.map((si, idx) => (
                                  <SelectItem key={`${si.sro_item_id}-${idx}`} value={si.sro_item_desc} className="text-xs">
                                    {si.sro_item_desc}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <Input
                              placeholder="Optional SRO Serial No (e.g. 50)"
                              value={fbrSroItemSerialNo}
                              onChange={(e) => setFbrSroItemSerialNo(e.target.value)}
                              className="text-xs bg-background"
                            />
                          )}
                        </div>

                        {/* FBR Sector & Fiscal Classification: Fixed Retail Price, FED, Extra Tax */}
                        <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold">Printed Retail / Notified Value</Label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={fbrFixedNotifiedValue}
                              onChange={(e) =>
                                setFbrFixedNotifiedValue(e.target.value === "" ? "" : Number(e.target.value))
                              }
                              className="font-mono text-xs bg-background"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold">FED Payable (Rs.)</Label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={fbrFedPayable}
                              onChange={(e) =>
                                setFbrFedPayable(e.target.value === "" ? "" : Number(e.target.value))
                              }
                              className="font-mono text-xs bg-background"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold">Extra Tax (Rs.)</Label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={fbrExtraTax}
                              onChange={(e) =>
                                setFbrExtraTax(e.target.value === "" ? "" : Number(e.target.value))
                              }
                              className="font-mono text-xs bg-background"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="prod_desc">
                      Product Description <span className="text-muted-foreground font-normal">(Optional)</span>
                    </Label>
                    <Textarea
                      id="prod_desc"
                      placeholder="Specifications, packaging details, ingredients..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={2}
                    />
                  </div>

                  {/* Product Image / Visual Media (Morph Attachment) */}
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>
                      Product Visual / Image <span className="text-muted-foreground font-normal">(Optional)</span>
                    </Label>
                    <div className="flex items-center gap-4 p-3 rounded-lg border border-dashed border-border/80 bg-muted/10">
                      <div className="relative h-16 w-16 shrink-0 rounded-lg border border-border bg-muted/30 flex items-center justify-center overflow-hidden">
                        {imagePreview ? (
                          <img
                            src={imagePreview}
                            alt="Preview"
                            className="h-full w-full object-cover"
                          />
                        ) : imageUrl ? (
                          <img
                            src={imageUrl}
                            alt="Current"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <IconPhoto className="h-6 w-6 text-muted-foreground/50" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <Input
                          id="prod_image_file"
                          type="file"
                          accept="image/*"
                          onChange={handleImageFileChange}
                          className="text-xs file:mr-2.5 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#2CA01C] file:text-white hover:file:bg-[#248417] hover:file:cursor-pointer"
                        />
                        <p className="text-[11px] text-muted-foreground">
                          Upload PNG, JPG, or SVG packaging image. Automatically uploaded to polymorphic attachments.
                        </p>
                      </div>
                      {(imageFile || imagePreview) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setImageFile(null);
                            setImagePreview(null);
                          }}
                          className="text-xs text-destructive hover:bg-destructive/10"
                        >
                          Clear
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* TAB 2: PRICING & TAXES */}
              <TabsContent value="pricing" className="space-y-4 pt-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Purchase Cost */}
                  <div className="space-y-1.5">
                    <Label htmlFor="cost_price">
                      Purchase Cost Price (PKR) <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="cost_price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={costPrice}
                      onChange={(e) => setCostPrice(e.target.value === "" ? "" : Number(e.target.value))}
                      className="font-mono"
                    />
                    <p className="text-[11px] text-muted-foreground">Your landing purchase cost</p>
                  </div>

                  {/* Retail MRP */}
                  <div className="space-y-1.5">
                    <Label htmlFor="retail_price">
                      Retail Counter Price / MRP (PKR) <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="retail_price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={retailPrice}
                      onChange={(e) => setRetailPrice(e.target.value === "" ? "" : Number(e.target.value))}
                      className="font-mono font-semibold"
                    />
                    <p className="text-[11px] text-muted-foreground">POS checkout rate for walk-in customers</p>
                  </div>

                  {/* Wholesale Price */}
                  <div className="space-y-1.5">
                    <Label htmlFor="wholesale_price">
                      Wholesale Trade Price (PKR) <span className="text-muted-foreground font-normal">(Optional)</span>
                    </Label>
                    <Input
                      id="wholesale_price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={wholesalePrice}
                      onChange={(e) => setWholesalePrice(e.target.value === "" ? "" : Number(e.target.value))}
                      className="font-mono"
                    />
                    <p className="text-[11px] text-muted-foreground">Rate for distribution & bulk buyers</p>
                  </div>

                  {/* Min Price Floor */}
                  <div className="space-y-1.5">
                    <Label htmlFor="min_price">
                      Minimum Floor Price (PKR) <span className="text-muted-foreground font-normal">(Optional)</span>
                    </Label>
                    <Input
                      id="min_price"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Optional price floor"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value === "" ? "" : Number(e.target.value))}
                      className="font-mono"
                    />
                    <p className="text-[11px] text-muted-foreground">Salesmen cannot discount below this floor</p>
                  </div>

                  {/* Margin Preview Banner */}
                  <div className="sm:col-span-2 p-3 rounded-lg border bg-muted/40 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground font-medium">Estimated Gross Margin:</span>
                    <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400 font-mono">
                      {marginPct}% markup (Rs. {(Number(retailPrice) - Number(costPrice)).toFixed(2)} / unit)
                    </span>
                  </div>

                  {/* Sales Tax Rate */}
                  <div className="space-y-1.5">
                    <Label htmlFor="tax_rate">
                      Sales Tax Rate (%) <span className="text-muted-foreground font-normal">(Optional)</span>
                    </Label>
                    <Input
                      id="tax_rate"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      placeholder="0.00"
                      value={taxRate}
                      onChange={(e) => setTaxRate(e.target.value === "" ? "" : Number(e.target.value))}
                      className="font-mono"
                    />
                    <p className="text-[11px] text-muted-foreground">Standard Pakistani sales tax is 18.00%</p>
                  </div>

                  {/* FBR 3rd Schedule Toggle */}
                  <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
                    <div className="space-y-0.5">
                      <Label htmlFor="fbr_third" className="cursor-pointer font-medium text-xs">
                        FBR Third Schedule Item
                      </Label>
                      <p className="text-[11px] text-muted-foreground">
                        Tax is levied on printed Retail MRP rather than wholesale price
                      </p>
                    </div>
                    <Switch
                      id="fbr_third"
                      checked={isThirdSchedule}
                      onCheckedChange={setIsThirdSchedule}
                    />
                  </div>
                </div>
              </TabsContent>

              {/* TAB 3: MULTI-UOM CARTON CONVERSIONS */}
              <TabsContent value="uom" className="space-y-3 pt-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-semibold">Packaging Unit Conversions</h4>
                    <p className="text-[11px] text-muted-foreground">
                      Define wholesale boxes or cartons (e.g. 1 Carton = 24 Pieces). Selling 1 carton auto-deducts 24 pieces from inventory.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddUomConversion}
                    className="gap-1 text-xs"
                  >
                    <IconPlus className="h-3.5 w-3.5" />
                    Add Packaging Unit
                  </Button>
                </div>

                {uomConversions.length === 0 ? (
                  <div className="p-6 text-center border rounded-lg border-dashed text-xs text-muted-foreground">
                    No packaging units added. Product will be sold in base units ({baseUnit}).
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {uomConversions.map((conv, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg border bg-muted/20 grid grid-cols-1 sm:grid-cols-5 gap-2 items-center text-xs"
                      >
                        <div>
                          <Label className="text-[11px]">
                            Unit Name <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            value={conv.unit_name}
                            onChange={(e) => {
                              const copy = [...uomConversions];
                              copy[idx].unit_name = e.target.value;
                              setUomConversions(copy);
                            }}
                            placeholder="e.g. Carton (24)"
                            className="h-8 text-xs"
                          />
                        </div>

                        <div>
                          <Label className="text-[11px]">
                            Pieces / Carton <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            type="number"
                            min="1"
                            value={conv.conversion_factor}
                            onChange={(e) => {
                              const copy = [...uomConversions];
                              copy[idx].conversion_factor = Number(e.target.value) || 1;
                              setUomConversions(copy);
                            }}
                            className="h-8 text-xs font-mono"
                          />
                        </div>

                        <div>
                          <Label className="text-[11px]">
                            Carton Barcode <span className="text-muted-foreground font-normal">(Optional)</span>
                          </Label>
                          <Input
                            value={conv.carton_barcode || ""}
                            onChange={(e) => {
                              const copy = [...uomConversions];
                              copy[idx].carton_barcode = e.target.value;
                              setUomConversions(copy);
                            }}
                            placeholder="Barcode"
                            className="h-8 text-xs font-mono"
                          />
                        </div>

                        <div>
                          <Label className="text-[11px]">
                            Carton Wholesale (Rs) <span className="text-muted-foreground font-normal">(Optional)</span>
                          </Label>
                          <Input
                            type="number"
                            min="0"
                            value={conv.carton_wholesale_price || ""}
                            onChange={(e) => {
                              const copy = [...uomConversions];
                              copy[idx].carton_wholesale_price = Number(e.target.value) || 0;
                              setUomConversions(copy);
                            }}
                            className="h-8 text-xs font-mono"
                          />
                        </div>

                        <div className="flex items-center gap-1 pt-4 justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveUomConversion(idx)}
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          >
                            <IconTrash className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* TAB 4: BRANCH STOCKS & REORDER */}
              <TabsContent value="stock" className="space-y-4 pt-3">
                <div className="space-y-1.5">
                  <Label htmlFor="reorder_level">
                    Low Stock Alert Threshold (Overall) <span className="text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <Input
                    id="reorder_level"
                    type="number"
                    min="0"
                    value={reorderLevel}
                    onChange={(e) => setReorderLevel(Number(e.target.value) || 0)}
                    className="font-mono h-9"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    System triggers a low-stock alert when total inventory drops below this quantity.
                  </p>
                </div>

                {!editingProductId && (
                  <div className="space-y-2 pt-2 border-t">
                    <Label className="text-xs font-semibold">
                      Initial Opening Stock per Shop / Godown
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Enter opening inventory counts for each registered physical location.
                    </p>

                    <div className="space-y-2">
                      {branches.map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20 text-xs"
                        >
                          <div className="space-y-0.5">
                            <span className="font-semibold text-foreground flex items-center gap-1.5">
                              {b.type === "warehouse_godown" ? (
                                <IconBuildingWarehouse className="h-3.5 w-3.5 text-blue-600" />
                              ) : (
                                <IconBuildingStore className="h-3.5 w-3.5 text-emerald-600" />
                              )}
                              {b.name}
                            </span>
                            <span className="text-[11px] text-muted-foreground font-mono uppercase">
                              {b.code} — {b.city}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              min="0"
                              placeholder="0"
                              value={initialStocks[b.id] || ""}
                              onChange={(e) =>
                                setInitialStocks({
                                  ...initialStocks,
                                  [b.id]: Number(e.target.value) || 0,
                                })
                              }
                              className="h-8 w-24 text-right font-mono"
                            />
                            <span className="text-xs text-muted-foreground">{baseUnit}s</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>

            <DialogFooter className="pt-3 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsProductModalOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="gap-2">
                {isSubmitting && <IconRefresh className="h-4 w-4 animate-spin" />}
                {isSubmitting
                  ? editingProductId
                    ? "Saving Changes..."
                    : "Creating Product..."
                  : editingProductId
                  ? "Save Changes"
                  : "Create Product"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* PRODUCT PRIMARY INFORMATION MODAL */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <IconBox className="h-5 w-5 text-primary" />
              Product Profile: {detailProduct?.name}
            </DialogTitle>
            <DialogDescription>
              Primary master catalogue attributes, identifiers, category, brand, and packaging units.
            </DialogDescription>
          </DialogHeader>

          {detailProduct && (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-3.5 p-3 rounded-lg border bg-muted/20">
                <div className="h-14 w-14 shrink-0 rounded-lg bg-muted/40 overflow-hidden flex items-center justify-center border">
                  <img
                    src={detailProduct.image_url || DEFAULT_PRODUCT_IMAGE}
                    alt={detailProduct.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-bold text-base text-foreground truncate">{detailProduct.name}</div>
                  {detailProduct.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{detailProduct.description}</p>
                  )}
                </div>
              </div>

              {/* Primary Attributes Grid */}
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-muted/40 border border-border/50 text-xs">
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">SKU / Code</span>
                  <div className="font-mono font-bold text-sm mt-0.5">{detailProduct.sku}</div>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">Barcode</span>
                  <div className="font-mono text-sm mt-0.5">{detailProduct.barcode || "—"}</div>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">Category</span>
                  <div className="font-semibold text-sm mt-0.5">{detailProduct.category_name || "—"}</div>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">Brand / Principal</span>
                  <div className="font-semibold text-sm mt-0.5">{detailProduct.brand_name || "—"}</div>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">Base Unit (UOM)</span>
                  <div className="font-mono font-semibold text-sm mt-0.5">{detailProduct.base_unit || "Piece"}</div>
                </div>
              </div>

              {/* UOM packaging display */}
              {detailProduct.uom_conversions.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Packaging Conversions
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {detailProduct.uom_conversions.map((conv, i) => (
                      <div key={i} className="p-2 rounded border bg-muted/20 space-y-0.5">
                        <div className="font-semibold">{conv.unit_name}</div>
                        <div className="text-muted-foreground">
                          1 {conv.unit_name} = {conv.conversion_factor} {detailProduct.base_unit}s
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDetailOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CATEGORY MANAGEMENT & DIRECTORY MODAL */}
      <Dialog open={isCategoryModalOpen} onOpenChange={setIsCategoryModalOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <IconTag className="h-5 w-5 text-primary" />
              Category Management & Taxonomy
            </DialogTitle>
            <DialogDescription>
              Organize your product catalogue into standard FMCG categories and departments.
            </DialogDescription>
          </DialogHeader>

          <Tabs
            value={categoryModalTab}
            onValueChange={(val) => setCategoryModalTab(val as "list" | "create")}
            className="w-full pt-1"
          >
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="list">
                Category Directory ({categories.length})
              </TabsTrigger>
              <TabsTrigger value="create">
                + Add New Category
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: CATEGORY DIRECTORY */}
            <TabsContent value="list" className="space-y-3 pt-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <IconSearch className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search categories by name or code..."
                    value={categorySearchQuery}
                    onChange={(e) => setCategorySearchQuery(e.target.value)}
                    className="pl-8 h-9 text-xs"
                  />
                </div>
                <Button
                  size="sm"
                  onClick={() => setCategoryModalTab("create")}
                  className="h-9 gap-1 text-xs"
                >
                  <IconPlus className="h-3.5 w-3.5" />
                  Add Category
                </Button>
              </div>

              <div className="rounded-lg border divide-y max-h-[360px] overflow-y-auto">
                {categories
                  .filter(
                    (c) =>
                      c.name.toLowerCase().includes(categorySearchQuery.toLowerCase()) ||
                      c.code.toLowerCase().includes(categorySearchQuery.toLowerCase())
                  )
                  .map((c) => (
                    <div
                      key={c.id}
                      onClick={() => {
                        setCategoryId(c.id);
                        setIsCategoryModalOpen(false);
                        toast.success(`Selected category: ${c.name}`);
                      }}
                      className={cn(
                        "p-3 flex items-center justify-between cursor-pointer transition-colors group",
                        categoryId === c.id
                          ? "bg-primary/10 border-l-4 border-l-primary font-medium"
                          : "hover:bg-muted/60"
                      )}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                            {c.name}
                          </span>
                          <span className="font-mono text-[11px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground border">
                            {c.code}
                          </span>
                        </div>
                        {c.description && (
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {c.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                          {c.product_count} {c.product_count === 1 ? "item" : "items"}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                          Active
                        </span>
                        <Button
                          size="sm"
                          type="button"
                          variant={categoryId === c.id ? "default" : "outline"}
                          className="h-7 text-xs px-2.5 ml-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCategoryId(c.id);
                            setIsCategoryModalOpen(false);
                            toast.success(`Selected category: ${c.name}`);
                          }}
                        >
                          {categoryId === c.id ? "Selected" : "Select"}
                        </Button>
                      </div>
                    </div>
                  ))}

                {categories.length === 0 && (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    No categories registered yet.
                  </div>
                )}
              </div>
            </TabsContent>

            {/* TAB 2: CREATE CATEGORY FORM */}
            <TabsContent value="create" className="space-y-3 pt-3">
              <form onSubmit={handleCreateCategory} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="cat_name">
                    Category Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="cat_name"
                    placeholder="e.g. Beverages & Juices"
                    value={categoryName}
                    onChange={(e) => {
                      setCategoryName(e.target.value);
                      if (!categoryCode) {
                        setCategoryCode(`CAT-${e.target.value.slice(0, 3).toUpperCase()}`);
                      }
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat_code">
                    Category Code <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="cat_code"
                    placeholder="e.g. CAT-BEV"
                    value={categoryCode}
                    onChange={(e) => setCategoryCode(e.target.value.toUpperCase())}
                    className="font-mono uppercase"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat_parent">
                    Parent Category <span className="text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <Select
                    value={categoryParentId ? String(categoryParentId) : "0"}
                    onValueChange={(val) => setCategoryParentId(Number(val))}
                  >
                    <SelectTrigger id="cat_parent">
                      <SelectValue placeholder="Choose One" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0" className="text-muted-foreground">Choose One (Main Category - No Parent)</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat_desc">
                    Description <span className="text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <Textarea
                    id="cat_desc"
                    placeholder="Category notes..."
                    value={categoryDesc}
                    onChange={(e) => setCategoryDesc(e.target.value)}
                    rows={2}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCategoryModalTab("list")}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSavingQuickCategory}
                    className="gap-1.5"
                  >
                    {isSavingQuickCategory && <IconRefresh className="h-4 w-4 animate-spin" />}
                    {isSavingQuickCategory ? "Saving..." : "Save Category"}
                  </Button>
                </div>
              </form>
            </TabsContent>
          </Tabs>

          <DialogFooter className="pt-2 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCategoryModalOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* BRAND MANAGEMENT & DIRECTORY MODAL */}
      <Dialog open={isBrandModalOpen} onOpenChange={setIsBrandModalOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <IconBuildingFactory2 className="h-5 w-5 text-primary" />
              Brand & Principal Management
            </DialogTitle>
            <DialogDescription>
              Register and monitor manufacturers, brand principals, and suppliers.
            </DialogDescription>
          </DialogHeader>

          <Tabs
            value={brandModalTab}
            onValueChange={(val) => setBrandModalTab(val as "list" | "create")}
            className="w-full pt-1"
          >
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="list">
                Brand Directory ({brands.length})
              </TabsTrigger>
              <TabsTrigger value="create">
                + Add New Brand
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: BRAND DIRECTORY */}
            <TabsContent value="list" className="space-y-3 pt-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <IconSearch className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search brands by name or code..."
                    value={brandSearchQuery}
                    onChange={(e) => setBrandSearchQuery(e.target.value)}
                    className="pl-8 h-9 text-xs"
                  />
                </div>
                <Button
                  size="sm"
                  onClick={() => setBrandModalTab("create")}
                  className="h-9 gap-1 text-xs"
                >
                  <IconPlus className="h-3.5 w-3.5" />
                  Add Brand
                </Button>
              </div>

              <div className="rounded-lg border divide-y max-h-[360px] overflow-y-auto">
                {brands
                  .filter(
                    (b) =>
                      b.name.toLowerCase().includes(brandSearchQuery.toLowerCase()) ||
                      b.code.toLowerCase().includes(brandSearchQuery.toLowerCase())
                  )
                  .map((b) => (
                    <div
                      key={b.id}
                      onClick={() => {
                        setBrandId(b.id);
                        setIsBrandModalOpen(false);
                        toast.success(`Selected brand: ${b.name}`);
                      }}
                      className={cn(
                        "p-3 flex items-center justify-between cursor-pointer transition-colors group",
                        brandId === b.id
                          ? "bg-primary/10 border-l-4 border-l-primary font-medium"
                          : "hover:bg-muted/60"
                      )}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                            {b.name}
                          </span>
                          <span className="font-mono text-[11px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground border">
                            {b.code}
                          </span>
                          {b.category_name && (
                            <span className="text-[11px] bg-primary/10 text-primary px-1.5 py-0.5 rounded border border-primary/20">
                              {b.category_name}
                            </span>
                          )}
                        </div>
                        {b.origin && (
                          <span className="inline-block text-[11px] text-muted-foreground">
                            Origin: {b.origin}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                          {b.product_count} {b.product_count === 1 ? "item" : "items"}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                          Active
                        </span>
                        <Button
                          size="sm"
                          type="button"
                          variant={brandId === b.id ? "default" : "outline"}
                          className="h-7 text-xs px-2.5 ml-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            setBrandId(b.id);
                            setIsBrandModalOpen(false);
                            toast.success(`Selected brand: ${b.name}`);
                          }}
                        >
                          {brandId === b.id ? "Selected" : "Select"}
                        </Button>
                      </div>
                    </div>
                  ))}

                {brands.length === 0 && (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    No brands registered yet.
                  </div>
                )}
              </div>
            </TabsContent>

            {/* TAB 2: CREATE BRAND FORM */}
            <TabsContent value="create" className="space-y-3 pt-3">
              <form onSubmit={handleCreateBrand} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="quick_brand_category">
                    Category <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={(brandCategoryId || categoryId) ? String(brandCategoryId || categoryId) : "0"}
                    onValueChange={(val) => setBrandCategoryId(Number(val))}
                  >
                    <SelectTrigger id="quick_brand_category">
                      <SelectValue placeholder="Choose One" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0" className="text-muted-foreground">
                        Choose One
                      </SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="brand_name">
                    Brand Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="brand_name"
                    placeholder="e.g. Nestle Pakistan"
                    value={brandName}
                    onChange={(e) => {
                      setBrandName(e.target.value);
                      if (!brandCode) {
                        setBrandCode(`BRD-${e.target.value.slice(0, 3).toUpperCase()}`);
                      }
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="brand_code">
                    Brand Code <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="brand_code"
                    placeholder="e.g. BRD-NES"
                    value={brandCode}
                    onChange={(e) => setBrandCode(e.target.value.toUpperCase())}
                    className="font-mono uppercase"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="brand_origin">
                    Country / Origin <span className="text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <Input
                    id="brand_origin"
                    placeholder="e.g. Pakistan"
                    value={brandOrigin}
                    onChange={(e) => setBrandOrigin(e.target.value)}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setBrandModalTab("list")}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSavingQuickBrand}
                    className="gap-1.5"
                  >
                    {isSavingQuickBrand && <IconRefresh className="h-4 w-4 animate-spin" />}
                    {isSavingQuickBrand ? "Saving..." : "Save Brand"}
                  </Button>
                </div>
              </form>
            </TabsContent>
          </Tabs>

          <DialogFooter className="pt-2 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsBrandModalOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE PRODUCT CONFIRMATION DIALOG */}
      <AlertDialog
        open={Boolean(deletingProduct)}
        onOpenChange={(open) => !open && setDeletingProduct(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <IconAlertTriangle className="h-5 w-5" />
              Remove Product from Catalogue?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>
                  Are you sure you want to permanently delete{" "}
                  <strong className="text-foreground">{deletingProduct?.name}</strong>{" "}
                  (<code>{deletingProduct?.sku}</code>)?
                </p>
                <p className="text-xs text-muted-foreground">
                  All associated packaging unit conversions and inventory records will be removed.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDeleteProduct();
              }}
              disabled={isDeletingProduct}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-1.5"
            >
              {isDeletingProduct && <IconRefresh className="h-4 w-4 animate-spin" />}
              {isDeletingProduct ? "Deleting..." : "Confirm Deletion"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

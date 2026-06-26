/**
 * Form component for adding/editing expenses
 */

import React, { useState, useEffect } from "react";
import { ExpenseFormData } from "../types";
import { TextField, SelectBox, Button, Modal } from "../vibes";
import { useExpenseForm } from "../hooks/useExpenseForm";
import { fetchCategories, createCategory, updateCategory, deleteCategory } from "../services/api";

interface Category {
  id: number;
  name: string;
}

interface ExpenseFormProps {
  initialData?: Partial<ExpenseFormData>;
  onSubmit: (data: ExpenseFormData) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}

export function ExpenseForm({
  initialData,
  onSubmit,
  onCancel,
  submitLabel = "Add Expense",
}: ExpenseFormProps) {
  const { formData, errors, isSubmitting, handleChange, handleSubmit } =
    useExpenseForm({ initialData, onSubmit });

  const [categories, setCategories] = useState<Category[]>([]);
  const [isManageCategoryOpen, setIsManageCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState("");

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await fetchCategories();
      setCategories(data);
    } catch (error) {
      console.error("Failed to load categories:", error);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      setCategoryError("Category name is required");
      return;
    }
    setIsCreatingCategory(true);
    try {
      await createCategory(newCategoryName.trim());
      await loadCategories();
      handleChange("category", newCategoryName.trim());
      setNewCategoryName("");
      setCategoryError("");
    } catch (error: any) {
      setCategoryError(error.message || "Failed to create category");
    } finally {
      setIsCreatingCategory(false);
    }
  };

  const handleEditCategory = async (category: Category) => {
    if (!editName.trim()) {
      setEditError("Category name is required");
      return;
    }
    try {
      await updateCategory(category.id, editName.trim());
      await loadCategories();
      setEditingCategory(null);
      setEditName("");
      setEditError("");
    } catch (error: any) {
      setEditError(error.message || "Failed to update category");
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"? This will affect all expenses under this category.`
    );
    if (!confirmed) return;

    try {
      const data = await deleteCategory(category.id);
      alert(`Category deleted. ${data.affected_expenses} expenses affected.`);
      await loadCategories();
    } catch (error) {
      alert("Failed to delete category");
    }
  };

  const categoryOptions = categories.map((category) => ({
    value: category.name,
    label: category.name,
  }));

  return (
    <>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <TextField
          label="Amount"
          type="number"
          step="0.01"
          placeholder="0.00"
          value={formData.amount}
          onChange={(e) => handleChange("amount", e.target.value)}
          error={errors.amount}
          fullWidth
          required
        />

        <TextField
          label="Description"
          type="text"
          placeholder="Enter description"
          value={formData.description}
          onChange={(e) => handleChange("description", e.target.value)}
          error={errors.description}
          fullWidth
          required
        />

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-end" }}>
          <div style={{ flex: 1 }}>
            <SelectBox
              label="Category"
              options={categoryOptions}
              value={formData.category}
              onChange={(e) => handleChange("category", e.target.value)}
              error={errors.category}
              fullWidth
              required
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsManageCategoryOpen(true)}
          >
            Manage
          </Button>
        </div>

        <TextField
          label="Date"
          type="date"
          value={formData.date}
          onChange={(e) => handleChange("date", e.target.value)}
          error={errors.date}
          fullWidth
          required
          max={new Date().toISOString().split("T")[0]}
        />

        <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
          <Button type="submit" variant="primary" disabled={isSubmitting} fullWidth>
            {isSubmitting ? "Submitting..." : submitLabel}
          </Button>
          {onCancel && (
            <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <Modal
        isOpen={isManageCategoryOpen}
        onClose={() => {
          setIsManageCategoryOpen(false);
          setNewCategoryName("");
          setCategoryError("");
          setEditingCategory(null);
          setEditName("");
          setEditError("");
        }}
        title="Manage Categories"
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* Add new category */}
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-end" }}>
            <div style={{ flex: 1 }}>
              <TextField
                label="New Category"
                type="text"
                placeholder="Enter category name"
                value={newCategoryName}
                onChange={(e) => { setNewCategoryName(e.target.value); setCategoryError(""); }}
                error={categoryError}
                fullWidth
              />
            </div>
            <Button
              type="button"
              variant="primary"
              onClick={handleAddCategory}
              disabled={isCreatingCategory}
            >
              {isCreatingCategory ? "Adding..." : "+ Add"}
            </Button>
          </div>

          {/* Category list */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxHeight: "300px", overflowY: "auto" }}>
            {categories.map((category) => (
              <div key={category.id}>
                {editingCategory?.id === category.id ? (
                  <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-end" }}>
                    <div style={{ flex: 1 }}>
                      <TextField
                        label=""
                        type="text"
                        value={editName}
                        onChange={(e) => { setEditName(e.target.value); setEditError(""); }}
                        error={editError}
                        fullWidth
                      />
                    </div>
                    <Button type="button" variant="primary" onClick={() => handleEditCategory(category)}>
                      Save
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => { setEditingCategory(null); setEditName(""); setEditError(""); }}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.5rem", border: "1px solid #eee", borderRadius: "4px" }}>
                    <span>{category.name}</span>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => { setEditingCategory(category); setEditName(category.name); }}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => handleDeleteCategory(category)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}
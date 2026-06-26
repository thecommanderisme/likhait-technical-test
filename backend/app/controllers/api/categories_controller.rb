class Api::CategoriesController < ApplicationController
  def index
    categories = Category.active.order(:name)
    render json: categories
  end

  def create
    category = Category.new(category_params)

    if category.save
      render json: category, status: :created
    else
      render json: { errors: category.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def update
    category = Category.active.find(params[:id])

    if category.update(category_params)
      render json: category
    else
      render json: { errors: category.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def destroy
    category = Category.active.find(params[:id])
    expense_count = category.expenses.count

    category.soft_delete

    render json: {
      message: "Category deleted successfully",
      affected_expenses: expense_count
    }
  end

  private

  def category_params
    params.require(:category).permit(:name)
  end
end
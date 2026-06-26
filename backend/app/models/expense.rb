class Expense < ApplicationRecord
  belongs_to :category

  validates :date, comparison: { less_than_or_equal_to: -> { Date.today }, message: "cannot be in the future" }
  validates :amount, numericality: { greater_than: 0, message: "must be greater than 0" }
  validates :description, presence: true, length: { maximum: 255 }
end
class Expense < ApplicationRecord
  belongs_to :category

  validates :date, comparison: { less_than_or_equal_to: -> { Date.today }, message: "cannot be in the future" }
  validates :amount, numericality: { greater_than: 0, less_than_or_equal_to: 1_000_000, message: "must be greater than 0 and less than 1,000,000" }
  validates :description, presence: true, length: { maximum: 255 }
end
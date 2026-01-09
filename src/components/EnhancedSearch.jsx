import { useState } from 'react';
import { Search, Filter, X, SlidersHorizontal } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Card from './shared/Card';
import Button from './shared/Button';

function EnhancedSearch({ onSearch, onFilterChange, availableTags = [], availableUrgencies = ['low', 'medium', 'high'] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTags, setSelectedTags] = useState([]);
  const [selectedUrgency, setSelectedUrgency] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    onSearch(value);
  };

  const handleTagToggle = (tag) => {
    const newTags = selectedTags.includes(tag)
      ? selectedTags.filter(t => t !== tag)
      : [...selectedTags, tag];
    setSelectedTags(newTags);
    applyFilters({ tags: newTags, urgency: selectedUrgency, status: selectedStatus });
  };

  const handleUrgencyChange = (urgency) => {
    setSelectedUrgency(urgency);
    applyFilters({ tags: selectedTags, urgency, status: selectedStatus });
  };

  const handleStatusChange = (status) => {
    setSelectedStatus(status);
    applyFilters({ tags: selectedTags, urgency: selectedUrgency, status });
  };

  const applyFilters = (filters) => {
    if (onFilterChange) {
      onFilterChange(filters);
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedTags([]);
    setSelectedUrgency('all');
    setSelectedStatus('all');
    onSearch('');
    applyFilters({ tags: [], urgency: 'all', status: 'all' });
  };

  const hasActiveFilters = selectedTags.length > 0 || selectedUrgency !== 'all' || selectedStatus !== 'all' || searchQuery;

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-neutral-400" size={20} />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search requests by title, description, or tags..."
            className="w-full pl-12 pr-4 py-3 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery('');
                onSearch('');
              }}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 text-neutral-400 hover:text-neutral-600 transition-colors"
              aria-label="Clear search"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <Button
          variant={showFilters ? 'primary' : 'secondary'}
          onClick={() => setShowFilters(!showFilters)}
          leftIcon={<SlidersHorizontal size={18} />}
          className="shrink-0"
        >
          Filters
          {hasActiveFilters && !searchQuery && (
            <span className="ml-1 bg-white text-primary-600 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">
              {selectedTags.length + (selectedUrgency !== 'all' ? 1 : 0) + (selectedStatus !== 'all' ? 1 : 0)}
            </span>
          )}
        </Button>
      </div>

      {/* Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <Card className="shadow-md">
              <Card.Body className="p-6 space-y-6">
                {/* Status Filter */}
                <div>
                  <label className="block text-sm font-semibold text-neutral-700 mb-3">
                    Status
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {['all', 'open', 'in_progress', 'completed'].map(status => (
                      <button
                        key={status}
                        onClick={() => handleStatusChange(status)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                          selectedStatus === status
                            ? 'bg-primary-500 text-white shadow-md'
                            : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                        }`}
                      >
                        {status === 'all' ? 'All' : status.replace('_', ' ').charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Urgency Filter */}
                <div>
                  <label className="block text-sm font-semibold text-neutral-700 mb-3">
                    Urgency
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleUrgencyChange('all')}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        selectedUrgency === 'all'
                          ? 'bg-primary-500 text-white shadow-md'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                      }`}
                    >
                      All
                    </button>
                    {availableUrgencies.map(urgency => (
                      <button
                        key={urgency}
                        onClick={() => handleUrgencyChange(urgency)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                          selectedUrgency === urgency
                            ? urgency === 'high'
                              ? 'bg-rose-500 text-white shadow-md'
                              : urgency === 'medium'
                              ? 'bg-amber-500 text-white shadow-md'
                              : 'bg-emerald-500 text-white shadow-md'
                            : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                        }`}
                      >
                        {urgency.charAt(0).toUpperCase() + urgency.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tags Filter */}
                {availableTags.length > 0 && (
                  <div>
                    <label className="block text-sm font-semibold text-neutral-700 mb-3">
                      Tags ({selectedTags.length} selected)
                    </label>
                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
                      {availableTags.map(tag => (
                        <button
                          key={tag}
                          onClick={() => handleTagToggle(tag)}
                          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                            selectedTags.includes(tag)
                              ? 'bg-secondary-500 text-white shadow-md'
                              : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Clear Filters */}
                {hasActiveFilters && (
                  <div className="pt-4 border-t border-neutral-200">
                    <Button
                      variant="secondary"
                      onClick={clearFilters}
                      leftIcon={<X size={16} />}
                      fullWidth
                    >
                      Clear All Filters
                    </Button>
                  </div>
                )}
              </Card.Body>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Filters Summary */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-neutral-600">Active filters:</span>
          {searchQuery && (
            <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm flex items-center gap-1">
              Search: "{searchQuery}"
              <button onClick={() => { setSearchQuery(''); onSearch(''); }} className="hover:text-primary-900">
                <X size={14} />
              </button>
            </span>
          )}
          {selectedStatus !== 'all' && (
            <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm flex items-center gap-1">
              Status: {selectedStatus.replace('_', ' ')}
              <button onClick={() => handleStatusChange('all')} className="hover:text-primary-900">
                <X size={14} />
              </button>
            </span>
          )}
          {selectedUrgency !== 'all' && (
            <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm flex items-center gap-1">
              Urgency: {selectedUrgency}
              <button onClick={() => handleUrgencyChange('all')} className="hover:text-primary-900">
                <X size={14} />
              </button>
            </span>
          )}
          {selectedTags.map(tag => (
            <span key={tag} className="px-3 py-1 bg-secondary-100 text-secondary-700 rounded-full text-sm flex items-center gap-1">
              {tag}
              <button onClick={() => handleTagToggle(tag)} className="hover:text-secondary-900">
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default EnhancedSearch;


import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

import VendorSidebar from './VendorSidebar';
import Navbar from '../components/navbar';
import './vendorEnquiry.css'
import NavbarVendor from './vendorHeader';

const AllEnquiry = () => {
  const [enquiries, setEnquiries] = useState([]);
  const [filteredEnquiries, setFilteredEnquiries] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(null);
  const [activeSubMenu, setActiveSubMenu] = useState(null);
  const [vendorData, setVendorData] = useState({ selectType: '' });
  const [selectedEnquiries, setSelectedEnquiries] = useState([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [readStatus, setReadStatus] = useState('All');

  useEffect(() => {
    const vendorId = localStorage.getItem('vendorId');
    if (!vendorId) {
      alert('Vendor ID not found in local storage');
      return;
    }

    const vendortoken = localStorage.getItem('vendortoken');

    axios.post(`${process.env.REACT_APP_API_URL}/vendorData`, { vendortoken })
      .then(response => {
        if (response.data.status === 'ok') {
          setVendorData(response.data.data);
        } else {
          setError(response.data.message);
        }
      })
      .catch(error => {
        console.error('Error:', error);
        setError(error.message);
      });

    fetch(`${process.env.REACT_APP_API_URL}/getVendorEnquiry`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ vendorId })
    })
    .then(response => response.json())
    .then(data => {
      if (data.status === 'ok') {
        // Add read status to each enquiry if not present
        const enquiriesWithReadStatus = data.data.map(enquiry => ({
          ...enquiry,
          isRead: enquiry.isRead || false
        }));
        setEnquiries(enquiriesWithReadStatus);
        setFilteredEnquiries(enquiriesWithReadStatus);
      } else {
        console.error('Error:', data.message);
        setMessage('Error fetching enquiries: '  +data.message);
      }
    })
    .catch(error => {
      console.error('Fetch error:', error);
      setMessage('Error fetching enquiries');
    });
  }, []);

  useEffect(() => {
    filterEnquiries();
  }, [enquiries, searchKeyword, filterStatus, readStatus]);

  const filterEnquiries = () => {
    let filtered = enquiries;

    // Filter by search keyword
    if (searchKeyword) {
      filtered = filtered.filter(enquiry =>
        enquiry.productname?.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        enquiry.UserNumber?.includes(searchKeyword) ||
        enquiry.buyerName?.toLowerCase().includes(searchKeyword.toLowerCase())
      );
    }

    // Filter by status
    if (filterStatus !== 'All') {
      filtered = filtered.filter(enquiry => enquiry.status === filterStatus);
    }

    // Filter by read status
    if (readStatus === 'Unread') {
      filtered = filtered.filter(enquiry => !enquiry.isRead);
    } else if (readStatus === 'Read') {
      filtered = filtered.filter(enquiry => enquiry.isRead);
    }

    setFilteredEnquiries(filtered);
  };

  const handleSubMenuToggle = (index) => {
    setActiveSubMenu(activeSubMenu === index ? null : index);
  };

  const updateStatus = (enquiryId, status) => {
    axios.post(`${process.env.REACT_APP_API_URL}/updateEnquiryStatus`, { enquiryId, status })
      .then(response => {
        if (response.data.status === 'ok') {
          setEnquiries(enquiries.map(enquiry =>
            enquiry._id === enquiryId ? { ...enquiry, status } : enquiry
          ));
        } else {
          console.error('Error updating status:', response.data.message);
          setMessage('Error updating status: '  +response.data.message);
        }
      })
      .catch(error => {
        console.error('Error:', error);
        setMessage('Error updating status');
      });
  };

  const updateReadStatus = (enquiryIds, isRead) => {
    const ids = Array.isArray(enquiryIds) ? enquiryIds : [enquiryIds];
    
    // Update locally first for immediate UI feedback
    setEnquiries(enquiries.map(enquiry =>
      ids.includes(enquiry._id) ? { ...enquiry, isRead } : enquiry
    ));

    // Make API call to update on server
    axios.post(`${process.env.REACT_APP_API_URL}/updateEnquiryReadStatus`, { 
      enquiryIds: ids, 
      isRead 
    })
    .then(response => {
      if (response.data.status !== 'ok') {
        console.error('Error updating read status:', response.data.message);
        setMessage('Error updating read status: '  +response.data.message);
        // Revert changes if API call fails
        setEnquiries(enquiries.map(enquiry =>
          ids.includes(enquiry._id) ? { ...enquiry, isRead: !isRead } : enquiry
        ));
      }
    })
    .catch(error => {
      console.error('Error:', error);
      setMessage('Error updating read status');
      // Revert changes if API call fails
      setEnquiries(enquiries.map(enquiry =>
        ids.includes(enquiry._id) ? { ...enquiry, isRead: !isRead } : enquiry
      ));
    });
  };

  const handleSelectEnquiry = (enquiryId) => {
    setSelectedEnquiries(prev =>
      prev.includes(enquiryId)
        ? prev.filter(id => id !== enquiryId)
        : [...prev, enquiryId]
    );
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedEnquiries(filteredEnquiries.map(enquiry => enquiry._id));
    } else {
      setSelectedEnquiries([]);
    }
  };

  const handleBulkAction = (action) => {
    if (selectedEnquiries.length === 0) {
      alert('Please select enquiries first');
      return;
    }

    switch (action) {
      case 'markRead':
        updateReadStatus(selectedEnquiries, true);
        break;
      case 'markUnread':
        updateReadStatus(selectedEnquiries, false);
        break;
      case 'addStar':
        updateStarredStatus(selectedEnquiries, true);
        break;
      case 'delete':
        if (window.confirm('Are you sure you want to delete selected enquiries?')) {
          deleteEnquiries(selectedEnquiries);
        }
        break;
      default:
        break;
    }
    setSelectedEnquiries([]);
  };

  const updateStarredStatus = (enquiryIds, isStarred) => {
    const ids = Array.isArray(enquiryIds) ? enquiryIds : [enquiryIds];
    
    // Update locally first for immediate UI feedback
    setEnquiries(enquiries.map(enquiry =>
      ids.includes(enquiry._id) ? { ...enquiry, isStarred } : enquiry
    ));

    // Make API call to update on server
    axios.post(`${process.env.REACT_APP_API_URL}/updateEnquiryStarredStatus`, { 
      enquiryIds: ids, 
      isStarred 
    })
    .then(response => {
      if (response.data.status !== 'ok') {
        console.error('Error updating starred status:', response.data.message);
        setMessage('Error updating starred status: '  +response.data.message);
        // Revert changes if API call fails
        setEnquiries(enquiries.map(enquiry =>
          ids.includes(enquiry._id) ? { ...enquiry, isStarred: !isStarred } : enquiry
        ));
      }
    })
    .catch(error => {
      console.error('Error:', error);
      setMessage('Error updating starred status');
      // Revert changes if API call fails
      setEnquiries(enquiries.map(enquiry =>
        ids.includes(enquiry._id) ? { ...enquiry, isStarred: !isStarred } : enquiry
      ));
    });
  };

  const deleteEnquiries = (enquiryIds) => {
    const ids = Array.isArray(enquiryIds) ? enquiryIds : [enquiryIds];

    axios.post(`${process.env.REACT_APP_API_URL}/deleteEnquiries`, { 
      enquiryIds: ids 
    })
    .then(response => {
      if (response.data.status === 'ok') {
        // Remove deleted enquiries from state
        setEnquiries(enquiries.filter(enquiry => !ids.includes(enquiry._id)));
        setMessage(`Successfully deleted ${response.data.deletedCount} enquiries`);
      } else {
        console.error('Error deleting enquiries:', response.data.message);
        setMessage('Error deleting enquiries: '  +response.data.message);
      }
    })
    .catch(error => {
      console.error('Error:', error);
      setMessage('Error deleting enquiries');
    });
  };

  const getStatusCounts = () => {
    return {
      all: enquiries.length,
      unread: enquiries.filter(e => !e.isRead).length,
      read: enquiries.filter(e => e.isRead).length,
      pending: enquiries.filter(e => e.status === 'Pending').length,
      completed: enquiries.filter(e => e.status === 'Completed').length,
      cancelled: enquiries.filter(e => e.status === 'Cancelled').length
    };
  };

  const counts = getStatusCounts();

  return (
    <div>
      <NavbarVendor />
      <VendorSidebar />
       <div className='content-area'>
      <div className="inquiry-container">
        <div className="inquiry-header">
          <h2>Inquiry</h2>
          <div className="inquiry-actions">
            <button className="btn btn-primary">Export inquiry data</button>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="inquiry-tabs">
          <button 
            className={`tab ${readStatus === 'All' ? 'active' : ''}`}
            onClick={() => setReadStatus('All')}
          >
            All {counts.all}
          </button>
          <button 
            className={`tab ${readStatus === 'Unread' ? 'active' : ''}`}
            onClick={() => setReadStatus('Unread')}
          >
            Unread {counts.unread}
          </button>
          <button 
            className={`tab ${readStatus === 'Read' ? 'active' : ''}`}
            onClick={() => setReadStatus('Read')}
          >
            Read {counts.read}
          </button>
          <button 
            className={`tab ${filterStatus === 'Pending' ? 'active' : ''}`}
            onClick={() => setFilterStatus(filterStatus === 'Pending' ? 'All' : 'Pending')}
          >
            Pending {counts.pending}
          </button>
        </div>

        {/* Action Bar */}
        <div className="inquiry-action-bar">
          <div className="bulk-actions">
            <button 
              className="btn btn-outline-primary"
              onClick={() => handleBulkAction('markRead')}
              disabled={selectedEnquiries.length === 0}
            >
              Mark as Read
            </button>
            <button 
              className="btn btn-outline-primary"
              onClick={() => handleBulkAction('markUnread')}
              disabled={selectedEnquiries.length === 0}
            >
              Mark as Unread
            </button>
           
         
            <button 
              className="btn btn-outline-danger"
              onClick={() => handleBulkAction('delete')}
              disabled={selectedEnquiries.length === 0}
            >
              Delete
            </button>
          </div>
          
          <div className="search-filter">
            <select 
              className="form-select"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="All">Filter</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <input
              type="text"
              className="form-control"
              placeholder="Enter a keyword to search"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
            />
            <button className="btn btn-outline-secondary">
              <i className="fa fa-search"></i>
            </button>
          </div>
        </div>

        {/* Table Header */}
        <div className="inquiry-table-header">
          <div className="header-cell">
            <input
              type="checkbox"
              onChange={handleSelectAll}
              checked={selectedEnquiries.length === filteredEnquiries.length && filteredEnquiries.length > 0}
            />
          </div>
          <div className="header-cell">Inquiry Details</div>
          <div className="header-cell">Creation Time</div>
       
          <div className="header-cell">Buyer</div>
          <div className="header-cell">Owner</div>
          <div className="header-cell">Last Update</div>
          <div className="header-cell">Actions</div>
        </div>

        {/* Enquiry List */}
        <div className="inquiry-list">
          {message && <div className="alert alert-info">{message}</div>}
          {filteredEnquiries.length > 0 ? (
            filteredEnquiries.map((enquiry) => (
              <div 
                key={enquiry._id} 
                className={`inquiry-row ${!enquiry.isRead ? 'unread' : ''} ${selectedEnquiries.includes(enquiry._id) ? 'selected' : ''}`}
              >
                <div className="row-cell">
                  <input
                    type="checkbox"
                    checked={selectedEnquiries.includes(enquiry._id)}
                    onChange={() => handleSelectEnquiry(enquiry._id)}
                  />
                </div>
                
                <div className="row-cell inquiry-details">
                  <div className="product-info-inquiry">
                    <img
                      src={`${process.env.REACT_APP_API_URL}/${enquiry.product_id?.image[0].replace('\\', '/')}`}
                      alt={enquiry.productname}
                      className="product-image-inquiry"
                    />
                    <div className="product-details-inquiry">
                      <div className="product-name-inquiry">{enquiry.productname}</div>
                      <div className="product-price-inquiry">₹{enquiry.productPrice}</div>
                      <a href={`tel:${enquiry.UserNumber}`} className="contact-number">
                        <i className="fa fa-phone"></i> {enquiry.UserNumber}
                      </a>
                    </div>
                  </div>
                </div>
                
                <div className="row-cell">
                  {new Date(enquiry.createdAt || Date.now()).toLocaleDateString()}
                </div>
                
               
                
                <div className="row-cell">
                  {enquiry.buyerName || 'Anonymous'}
                </div>
                
                <div className="row-cell">
                  {vendorData.name || 'You'}
                </div>
                
                <div className="row-cell">
                  {new Date(enquiry.updatedAt || enquiry.createdAt || Date.now()).toLocaleDateString()}
                </div>
                
                <div className="row-cell actions">
                  <div className="status-buttons">
                    <button
                      className={`btn btn-sm ${enquiry.status === 'Pending' ? 'btn-warning' : 'btn-outline-warning'}`}
                      onClick={() => updateStatus(enquiry._id, 'Pending')}
                    >
                      Pending
                    </button>
                    <button
                      className={`btn btn-sm ${enquiry.status === 'Completed' ? 'btn-success' : 'btn-outline-success'}`}
                      onClick={() => updateStatus(enquiry._id, 'Completed')}
                    >
                      Completed
                    </button>
                    <button
                      className={`btn btn-sm ${enquiry.status === 'Cancelled' ? 'btn-danger' : 'btn-outline-danger'}`}
                      onClick={() => updateStatus(enquiry._id, 'Cancelled')}
                    >
                      Cancelled
                    </button>
                  </div>
                  <div className="read-actions">
                    {!enquiry.isRead ? (
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => updateReadStatus(enquiry._id, true)}
                      >
                        Mark as Read
                      </button>
                    ) : (
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => updateReadStatus(enquiry._id, false)}
                      >
                        Mark as Unread
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="no-inquiries">
              <div className="empty-state">
                <img src="/path/to/empty-box-icon.svg" alt="No inquiries" />
                <p>You have not received any inquiry</p>
              </div>
            </div>
          )}
        </div>
      </div>

    
    </div></div>
  );
};

export default AllEnquiry;
